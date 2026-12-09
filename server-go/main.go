package main

import (
	"encoding/json"
	"fmt"
	"net/http"
	"os"
	"sync"
	"time"
)

type Telemetry struct {
	Player   string  `json:"player"`
	X        float64 `json:"x"`
	Y        float64 `json:"y"`
	District string  `json:"district"`
	Wanted   int     `json:"wanted"`
	Cash     int     `json:"cash"`
	Updated  int64   `json:"updated"`
}

type Hub struct {
	mu      sync.RWMutex
	players map[string]Telemetry
}

func newHub() *Hub {
	return &Hub{players: make(map[string]Telemetry)}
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

func main() {
	hub := newHub()
	port := os.Getenv("GO_PORT")
	if port == "" {
		port = "8080"
	}

	http.HandleFunc("/health", withCORS(func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(map[string]string{"status": "ok", "service": "leonida-telemetry-go"})
	}))

	http.HandleFunc("/telemetry", withCORS(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		if r.Method == http.MethodPost {
			var t Telemetry
			if err := json.NewDecoder(r.Body).Decode(&t); err != nil {
				http.Error(w, `{"error":"invalid payload"}`, http.StatusBadRequest)
				return
			}
			if t.Player == "" {
				t.Player = "Driver"
			}
			t.Updated = time.Now().UnixMilli()
			hub.mu.Lock()
			hub.players[t.Player] = t
			hub.mu.Unlock()
			_ = json.NewEncoder(w).Encode(map[string]any{"ok": true, "telemetry": t})
			return
		}

		hub.mu.RLock()
		list := make([]Telemetry, 0, len(hub.players))
		cutoff := time.Now().Add(-2 * time.Minute).UnixMilli()
		for _, p := range hub.players {
			if p.Updated >= cutoff {
				list = append(list, p)
			}
		}
		hub.mu.RUnlock()
		_ = json.NewEncoder(w).Encode(map[string]any{"active": list})
	}))

	fmt.Printf("leonida-telemetry-go listening on http://localhost:%s\n", port)
	if err := http.ListenAndServe(":"+port, nil); err != nil {
		fmt.Fprintf(os.Stderr, "server error: %v\n", err)
		os.Exit(1)
	}
}
