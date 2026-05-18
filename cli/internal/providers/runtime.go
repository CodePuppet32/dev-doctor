package providers

type Runtime struct {
	WorkspaceRoot string
}

func (r Runtime) Root() string {
	return r.WorkspaceRoot
}
