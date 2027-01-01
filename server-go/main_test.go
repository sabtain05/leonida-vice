package main

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestTelemetryFleetRecordsAndPursuits(t *testing.T) {
	hub := newHub()
	mux := buildMux(hub)

	body := []byte(`{"player":"Sabtain","x":258,"y":0,"z":12,"speedKmh":418,"gear":"6","nitroPct":64,"nitroActive":true,"underglowOn":true,"radioOn":true,"driftSec":3.6,"vehicle":"Truffade Thrax","vehicleHpPct":42,"vehicleWrecked":false,"crashes":2,"contractTitle":"Coastal Nitro Blitz","contractProgress":100,"wanted":3,"cash":16500}`)
	req := httptest.NewRequest(http.MethodPost, "/telemetry", bytes.NewReader(body))
	rec := httptest.NewRecorder()
	mux.ServeHTTP(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d", rec.Code)
	}

	fleetReq := httptest.NewRequest(http.MethodGet, "/api/fleet", nil)
	fleetRec := httptest.NewRecorder()
	mux.ServeHTTP(fleetRec, fleetReq)
	var fleet struct {
		ActiveCount  int `json:"activeCount"`
		NeonCars     int `json:"neonCars"`
		ViceFmOnline int `json:"viceFmOnline"`
		TopSpeed     struct {
			Kmh int `json:"kmh"`
		} `json:"topSpeed"`
	}
	if err := json.Unmarshal(fleetRec.Body.Bytes(), &fleet); err != nil {
		t.Fatalf("decode fleet: %v", err)
	}
	if fleet.ActiveCount != 1 || fleet.TopSpeed.Kmh != 418 || fleet.NeonCars != 1 || fleet.ViceFmOnline != 1 {
		t.Fatalf("unexpected fleet response: %+v", fleet)
	}

	recReq := httptest.NewRequest(http.MethodGet, "/api/records", nil)
	recRes := httptest.NewRecorder()
	mux.ServeHTTP(recRes, recReq)
	var records struct {
		TopSpeedKmh      int     `json:"topSpeedKmh"`
		LongestDriftSec  float64 `json:"longestDriftSec"`
		NitroActivations int     `json:"nitroActivations"`
		TotalCrashes     int     `json:"totalCrashes"`
	}
	if err := json.Unmarshal(recRes.Body.Bytes(), &records); err != nil {
		t.Fatalf("decode records: %v", err)
	}
	if records.TopSpeedKmh != 418 || records.LongestDriftSec < 3.5 || records.NitroActivations != 1 || records.TotalCrashes != 2 {
		t.Fatalf("unexpected records response: %+v", records)
	}

	pursuitReq := httptest.NewRequest(http.MethodGet, "/api/pursuits", nil)
	pursuitRec := httptest.NewRecorder()
	mux.ServeHTTP(pursuitRec, pursuitReq)
	var pursuits struct {
		Pursuits []Telemetry `json:"pursuits"`
	}
	if err := json.Unmarshal(pursuitRec.Body.Bytes(), &pursuits); err != nil {
		t.Fatalf("decode pursuits: %v", err)
	}
	if len(pursuits.Pursuits) != 1 || pursuits.Pursuits[0].District != "OCEAN DRIVE" {
		t.Fatalf("unexpected pursuits response: %+v", pursuits)
	}
}
