package config

import (
	"bytes"
	"fmt"
	"os"
	"strings"

	"gopkg.in/yaml.v3"
)

func LoadFile(path string) (Config, error) {
	data, err := os.ReadFile(path)
	if err != nil {
		return Config{}, err
	}
	return Parse(data)
}

func Parse(data []byte) (Config, error) {
	var raw map[string]any
	if err := yaml.Unmarshal(data, &raw); err != nil {
		return Config{}, err
	}
	if raw == nil {
		return Config{}, fmt.Errorf("config must be a YAML object")
	}
	for key := range raw {
		if _, ok := KnownTopLevelFields[key]; !ok && !strings.HasPrefix(key, "x-") {
			return Config{}, fmt.Errorf("unknown top-level field: %s", key)
		}
	}
	for key := range raw {
		if strings.HasPrefix(key, "x-") {
			delete(raw, key)
		}
	}

	filtered, err := yaml.Marshal(raw)
	if err != nil {
		return Config{}, err
	}

	var cfg Config
	decoder := yaml.NewDecoder(bytes.NewReader(filtered))
	decoder.KnownFields(true)
	if err := decoder.Decode(&cfg); err != nil {
		return Config{}, err
	}
	ApplyDefaults(&cfg)
	if err := Validate(cfg); err != nil {
		return Config{}, err
	}
	return cfg, nil
}
