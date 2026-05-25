package commands

import (
	"bytes"
	"encoding/json"
	"os"
	"path/filepath"
	"testing"
)

func TestCheckJSONNoUploadGoldenCommand(t *testing.T) {
	root := writeMinimalConfig(t)
	previous, err := os.Getwd()
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() {
		_ = os.Chdir(previous)
	})
	if err := os.Chdir(root); err != nil {
		t.Fatal(err)
	}

	var out bytes.Buffer
	var stderr bytes.Buffer
	cmd := NewRootCommand()
	cmd.SetOut(&out)
	cmd.SetErr(&stderr)
	cmd.SetArgs([]string{"check", "--json", "--no-upload"})
	if err := cmd.Execute(); err != nil {
		t.Fatalf("check --json --no-upload failed: %v\nstderr=%s", err, stderr.String())
	}

	var body map[string]any
	if err := json.Unmarshal(out.Bytes(), &body); err != nil {
		t.Fatal(err)
	}
	if body["project"] != "golden-api" {
		t.Fatalf("unexpected project in JSON: %#v", body["project"])
	}
	if stderr.String() != "" {
		t.Fatalf("--no-upload should not attempt upload, stderr=%q", stderr.String())
	}
	assertNoSensitiveCLIJSON(t, out.Bytes())
}

func TestCheckJSONProfileNoUploadGoldenCommand(t *testing.T) {
	root := writeMinimalConfig(t)
	previous, err := os.Getwd()
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() {
		_ = os.Chdir(previous)
	})
	if err := os.Chdir(root); err != nil {
		t.Fatal(err)
	}

	var out bytes.Buffer
	var stderr bytes.Buffer
	cmd := NewRootCommand()
	cmd.SetOut(&out)
	cmd.SetErr(&stderr)
	cmd.SetArgs([]string{"check", "--json", "--profile", "api", "--no-upload"})
	if err := cmd.Execute(); err != nil {
		t.Fatalf("profile check failed: %v\nstderr=%s", err, stderr.String())
	}
	if !json.Valid(out.Bytes()) {
		t.Fatalf("expected JSON output: %s", out.String())
	}
	assertNoSensitiveCLIJSON(t, out.Bytes())
}

func writeMinimalConfig(t *testing.T) string {
	t.Helper()
	root := t.TempDir()
	config := []byte(`version: 1
project:
  name: golden-api
providers:
  enabled: []
rule_packs: []
profiles:
  api:
    providers: []
reporting:
  upload_results: true
  upload_machine_name: false
  upload_username: false
  upload_env_key_names: false
`)
	if err := os.WriteFile(filepath.Join(root, ".devdoctor.yml"), config, 0644); err != nil {
		t.Fatal(err)
	}
	return root
}

func assertNoSensitiveCLIJSON(t *testing.T, body []byte) {
	t.Helper()
	for _, forbidden := range [][]byte{
		[]byte("postgresql://"),
		[]byte("redis://"),
		[]byte("ddp_"),
		[]byte("raw output"),
		[]byte(os.Getenv("USERPROFILE")),
		[]byte(os.Getenv("HOME")),
	} {
		if len(forbidden) > 0 && bytes.Contains(body, forbidden) {
			t.Fatalf("CLI JSON contained forbidden value %q:\n%s", forbidden, string(body))
		}
	}
}
