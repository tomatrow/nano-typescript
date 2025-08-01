import type { UserPreferences } from "typescript"

/**
 * @param executablePath
 * @param options
 * @param  [stdin] - Optional text to write to stdin
 * @returns process result
 */
async function runAsync(
	executablePath: string,
	options: ConstructorParameters<typeof Process>[1],
	stdin?: string
) {
	return new Promise<{ code: number; stdout: string; stderr: string }>((resolve) => {
		const process = new Process(executablePath, options)

		let stdout = ""
		let stderr = ""

		process.onStdout((line) => (stdout += line))
		process.onStderr((line) => (stderr += line))
		process.onDidExit((code) => resolve({ code, stdout, stderr }))

		process.start()

		const writer = stdin && process.stdin?.getWriter()
		if (!writer) return

		writer.write(stdin)
		writer.close()
	})
}

let languageServer: LanguageClient | undefined

export async function activate() {
	console.log("activate")

	const serverPath = nova.path.join(nova.extension.globalStoragePath, "server")

	await runAsync("/usr/bin/env", {
		args: ["npm", "i", "typescript-language-server@latest"],
		cwd: serverPath
	})

	await new Promise((resolve) => setTimeout(resolve))

	languageServer = new LanguageClient(
		"typescript",
		"TypeScript",
		{
			path: nova.path.join(serverPath, "node_modules/.bin/typescript-language-server"),
			args: ["--stdio"]
		},
		{
			syntaxes: ["javascript", "typescript"],
			initializationOptions: {
				preferences: {
					includeCompletionsForModuleExports: false
				} satisfies UserPreferences
			}
		}
	)
	languageServer.start()
}

export async function deactivate() {
	console.log("deactivate")

	languageServer?.stop()
	languageServer = undefined
}
