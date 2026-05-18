package provider

import "runtime"

type OS string
type Arch string

const (
	OSDarwin        OS = "darwin"
	OSLinux         OS = "linux"
	OSWindowsWSL    OS = "windows_wsl"
	OSWindowsNative OS = "windows_native"

	ArchARM64 Arch = "arm64"
	ArchAMD64 Arch = "amd64"
)

type PlatformConstraint struct {
	OS   OS   `json:"os" yaml:"os"`
	Arch Arch `json:"arch,omitempty" yaml:"arch,omitempty"`
}

func CurrentPlatform() PlatformConstraint {
	osName := OS(runtime.GOOS)
	if runtime.GOOS == "windows" {
		osName = OSWindowsNative
	}
	return PlatformConstraint{OS: osName, Arch: Arch(runtime.GOARCH)}
}

func SupportedDesktopPlatforms() []PlatformConstraint {
	return []PlatformConstraint{
		{OS: OSDarwin},
		{OS: OSLinux},
		{OS: OSWindowsWSL},
	}
}
