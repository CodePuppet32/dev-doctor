package execution

type PromptRequest struct {
	CommandHash string      `json:"command_hash"`
	Consent     ConsentMode `json:"consent"`
	Message     string      `json:"message"`
}
