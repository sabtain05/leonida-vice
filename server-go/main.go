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
	Player          string  `json:"player"`
	X               float64 `json:"x"`
