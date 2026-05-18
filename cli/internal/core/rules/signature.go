package rules

func SignatureVerificationDeferred(manifest RulePack) bool {
	return !manifest.Signature.Required
}
