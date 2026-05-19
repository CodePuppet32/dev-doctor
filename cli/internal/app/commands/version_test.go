package commands

import (
	"bytes"
	"encoding/json"
	"strings"
	"testing"
)

func TestVersionCommandOutputsBuildMetadata(t *testing.T) {
	cmd := NewRootCommand()
	var out bytes.Buffer
	cmd.SetOut(&out)
	cmd.SetArgs([]string{"version"})
	if err := cmd.Execute(); err != nil {
		t.Fatal(err)
	}
	body := out.String()
	for _, expected := range []string{"version:", "commit:", "buildDate:", "channel:", "goVersion:", "platform:"} {
		if !strings.Contains(body, expected) {
			t.Fatalf("expected %q in version output:\n%s", expected, body)
		}
	}
}

func TestVersionCommandSupportsJSON(t *testing.T) {
	cmd := NewRootCommand()
	var out bytes.Buffer
	cmd.SetOut(&out)
	cmd.SetArgs([]string{"version", "--json"})
	if err := cmd.Execute(); err != nil {
		t.Fatal(err)
	}
	var body map[string]string
	if err := json.Unmarshal(out.Bytes(), &body); err != nil {
		t.Fatal(err)
	}
	if body["version"] == "" || body["channel"] == "" || body["goVersion"] == "" {
		t.Fatalf("expected version JSON fallback fields, got %#v", body)
	}
}

func TestRootVersionFlagWorks(t *testing.T) {
	cmd := NewRootCommand()
	var out bytes.Buffer
	cmd.SetOut(&out)
	cmd.SetArgs([]string{"--version"})
	if err := cmd.Execute(); err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(out.String(), "dev") {
		t.Fatalf("expected fallback channel in --version output, got %q", out.String())
	}
}
