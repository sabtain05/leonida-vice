package main

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestTelemetryFleetAndPursuits(t *testing.T) {
	hub := newHub()
