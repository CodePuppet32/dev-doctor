package runner

import (
	"strings"
	"testing"

	"github.com/devdoctor/devdoctor/cli/internal/config"
)

func TestValidateProfileSelection(t *testing.T) {
	cfg := config.Config{
		Profiles: map[string]config.ProfileConfig{
			"api": {Root: "apps/api"},
			"web": {Root: "apps/web"},
		},
	}
	if err := ValidateProfileSelection(cfg, "api"); err != nil {
		t.Fatal(err)
	}
	if err := ValidateProfileSelection(cfg, "missing"); err == nil || !strings.Contains(err.Error(), "available profiles") {
		t.Fatalf("expected invalid profile error, got %v", err)
	}
	if err := ValidateProfileSelection(cfg, ""); err == nil || !strings.Contains(err.Error(), "multiple profiles") {
		t.Fatalf("expected multiple profile hint, got %v", err)
	}
}
