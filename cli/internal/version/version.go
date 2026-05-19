package version

import (
	"runtime"
)

var (
	Version = "0.0.0-dev"
	Commit  = "unknown"
	Date    = "unknown"
	Channel = "dev"
)

type Info struct {
	Version   string `json:"version"`
	Commit    string `json:"commit"`
	Date      string `json:"date"`
	Channel   string `json:"channel"`
	GoVersion string `json:"goVersion"`
	OS        string `json:"os"`
	Arch      string `json:"arch"`
}

func Current() Info {
	return Info{
		Version:   valueOrFallback(Version, "0.0.0-dev"),
		Commit:    valueOrFallback(Commit, "unknown"),
		Date:      valueOrFallback(Date, "unknown"),
		Channel:   valueOrFallback(Channel, "dev"),
		GoVersion: runtime.Version(),
		OS:        runtime.GOOS,
		Arch:      runtime.GOARCH,
	}
}

func Short() string {
	info := Current()
	return info.Version + " (" + info.Channel + ", " + info.Commit + ")"
}

func valueOrFallback(value string, fallback string) string {
	if value == "" {
		return fallback
	}
	return value
}
