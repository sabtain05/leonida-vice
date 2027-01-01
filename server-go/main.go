package main

import (
	"encoding/json"
	"fmt"
	"net/http"
	"os"
	"sort"
	"sync"
	"time"
)

type Telemetry struct {
	Player           string  `json:"player"`
	X                float64 `json:"x"`
	Y                float64 `json:"y"`
	Z                float64 `json:"z"`
	Heading          float64 `json:"heading"`
	SpeedKmh         int     `json:"speedKmh"`
	Gear             string  `json:"gear"`
	RpmRatio         float64 `json:"rpmRatio"`
	NitroPct         int     `json:"nitroPct"`
	NitroActive      bool    `json:"nitroActive"`
	UnderglowOn      bool    `json:"underglowOn"`
	RadioOn          bool    `json:"radioOn"`
	DriftSec         float64 `json:"driftSec"`
	Vehicle          string  `json:"vehicle"`
	VehicleCategory  string  `json:"vehicleCategory"`
	VehicleHpPct     int     `json:"vehicleHpPct"`
	VehicleWrecked   bool    `json:"vehicleWrecked"`
	Crashes          int     `json:"crashes"`
	District         string  `json:"district"`
	TimeOfDay        string  `json:"timeOfDay"`
	ContractTitle    string  `json:"contractTitle"`
	ContractProgress int     `json:"contractProgress"`
	Wanted           int     `json:"wanted"`
	Cash             int     `json:"cash"`
	Hp               int     `json:"hp"`
	Armor            int     `json:"armor"`
	Updated          int64   `json:"updated"`
}

type Hub struct {
	mu               sync.RWMutex
	players          map[string]Telemetry
	topSpeedKmh      int
	topDriver        string
	topVehicle       string
	bestDriftSec     float64
	bestDriftUser    string
	nitroActivations int
	totalCrashes     int
	totalWrecks      int
}

func newHub() *Hub {
	return &Hub{players: make(map[string]Telemetry)}
}

func classifyDistrict(x, z float64) string {
	if x >= 274 {
		return "VICE BEACH SHORELINE"
	}
	if x >= 165 {
		return "OCEAN DRIVE"
	}
	if z > 80 {
		return "PORT LEONIDA"
	}
	return "BRICKELL DOWNTOWN"
}

func withCORS(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type")
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next(w, r)
	}
}

func (h *Hub) record(t Telemetry) Telemetry {
	if t.Player == "" {
		t.Player = "Driver"
	}
	if t.District == "" {
		t.District = classifyDistrict(t.X, t.Z)
	}
	if t.Vehicle == "" {
		t.Vehicle = "ON FOOT"
	}
	if t.Gear == "" {
		t.Gear = "FOOT"
	}
	if t.TimeOfDay == "" {
		t.TimeOfDay = "Miami Golden Hour"
	}
	t.Updated = time.Now().UnixMilli()

	h.mu.Lock()
	prev, existed := h.players[t.Player]
	h.players[t.Player] = t
	if t.SpeedKmh > h.topSpeedKmh {
		h.topSpeedKmh = t.SpeedKmh
		h.topDriver = t.Player
		h.topVehicle = t.Vehicle
	}
	if t.DriftSec > h.bestDriftSec {
		h.bestDriftSec = t.DriftSec
		h.bestDriftUser = t.Player
	}
	if t.NitroActive {
		h.nitroActivations++
	}
	if existed {
		if t.Crashes > prev.Crashes {
			h.totalCrashes += t.Crashes - prev.Crashes
		}
		if t.VehicleWrecked && !prev.VehicleWrecked {
			h.totalWrecks++
		}
	} else {
		h.totalCrashes += t.Crashes
		if t.VehicleWrecked {
			h.totalWrecks++
		}
	}
	h.mu.Unlock()
	return t
}

func (h *Hub) activePlayers() []Telemetry {
	h.mu.RLock()
	defer h.mu.RUnlock()
	list := make([]Telemetry, 0, len(h.players))
	cutoff := time.Now().Add(-2 * time.Minute).UnixMilli()
	for _, p := range h.players {
		if p.Updated >= cutoff {
			list = append(list, p)
		}
	}
	sort.Slice(list, func(i, j int) bool {
		return list[i].SpeedKmh > list[j].SpeedKmh
	})
	return list
}

func buildMux(hub *Hub) *http.ServeMux {
	mux := http.NewServeMux()

	mux.HandleFunc("/health", withCORS(func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(map[string]any{
			"status":  "ok",
			"service": "leonida-telemetry-go",
			"version": "4.0.0",
			"world":   "Florida 3D Open World",
		})
	}))

	mux.HandleFunc("/telemetry", withCORS(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		if r.Method == http.MethodPost {
			var t Telemetry
			if err := json.NewDecoder(r.Body).Decode(&t); err != nil {
				http.Error(w, `{"error":"invalid payload"}`, http.StatusBadRequest)
				return
			}
			saved := hub.record(t)
			_ = json.NewEncoder(w).Encode(map[string]any{"ok": true, "telemetry": saved})
			return
		}
		_ = json.NewEncoder(w).Encode(map[string]any{"active": hub.activePlayers()})
	}))

	mux.HandleFunc("/api/fleet", withCORS(func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		active := hub.activePlayers()
		byDistrict := make(map[string]int)
		neonCount := 0
		radioListeners := 0
		wreckedCount := 0
		for _, p := range active {
			byDistrict[p.District]++
			if p.UnderglowOn {
				neonCount++
			}
			if p.RadioOn {
				radioListeners++
			}
			if p.VehicleWrecked {
				wreckedCount++
			}
		}
		hub.mu.RLock()
		recSpeed := hub.topSpeedKmh
		recDriver := hub.topDriver
		recVehicle := hub.topVehicle
		hub.mu.RUnlock()

		_ = json.NewEncoder(w).Encode(map[string]any{
			"activeCount":  len(active),
			"neonCars":     neonCount,
			"viceFmOnline": radioListeners,
			"wreckedCars":  wreckedCount,
			"byDistrict":   byDistrict,
			"topSpeed": map[string]any{
				"kmh":     recSpeed,
				"driver":  recDriver,
				"vehicle": recVehicle,
			},
			"drivers": active,
		})
	}))

	mux.HandleFunc("/api/records", withCORS(func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		hub.mu.RLock()
		defer hub.mu.RUnlock()
		_ = json.NewEncoder(w).Encode(map[string]any{
			"topSpeedKmh":      hub.topSpeedKmh,
			"topDriver":        hub.topDriver,
			"topVehicle":       hub.topVehicle,
			"longestDriftSec":  hub.bestDriftSec,
			"driftChampion":    hub.bestDriftUser,
			"nitroActivations": hub.nitroActivations,
			"totalCrashes":     hub.totalCrashes,
			"totalWrecks":      hub.totalWrecks,
		})
	}))

	mux.HandleFunc("/api/pursuits", withCORS(func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		active := hub.activePlayers()
		wanted := make([]Telemetry, 0)
		for _, p := range active {
			if p.Wanted > 0 {
				wanted = append(wanted, p)
			}
		}
		_ = json.NewEncoder(w).Encode(map[string]any{
			"dispatch": "VCPD Vice Interceptor Network",
			"pursuits": wanted,
		})
	}))

	return mux
}

func main() {
	hub := newHub()
	port := os.Getenv("GO_PORT")
	if port == "" {
		port = "8080"
	}

	fmt.Printf("leonida-telemetry-go v4.0 listening on http://localhost:%s\n", port)
	if err := http.ListenAndServe(":"+port, buildMux(hub)); err != nil {
		fmt.Fprintf(os.Stderr, "server error: %v\n", err)
		os.Exit(1)
	}
}
