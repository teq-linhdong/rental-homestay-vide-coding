package clock_test

import (
	"testing"
	"time"

	"happy-home/backend/internal/clock"
)

func TestSystemNowIsUTC(t *testing.T) {
	t.Parallel()

	if loc := (clock.System{}).Now().Location(); loc != time.UTC {
		t.Errorf("System.Now() location = %v, want UTC", loc)
	}
}

func TestFixedAdvancesOnlyWhenTold(t *testing.T) {
	t.Parallel()

	start := time.Date(2026, 12, 23, 7, 0, 0, 0, time.FixedZone("ICT", 7*3600))
	fixed := clock.NewFixed(start)

	if got := fixed.Now(); !got.Equal(start) || got.Location() != time.UTC {
		t.Fatalf("Now() = %v, want %v in UTC", got, start.UTC())
	}

	if got := fixed.Now(); !got.Equal(start) {
		t.Errorf("Now() moved without Advance: %v", got)
	}

	fixed.Advance(90 * time.Minute)

	if want := start.Add(90 * time.Minute); !fixed.Now().Equal(want) {
		t.Errorf("after Advance, Now() = %v, want %v", fixed.Now(), want)
	}

	reset := time.Date(2027, 1, 1, 0, 0, 0, 0, time.UTC)
	fixed.Set(reset)

	if !fixed.Now().Equal(reset) {
		t.Errorf("after Set, Now() = %v, want %v", fixed.Now(), reset)
	}
}
