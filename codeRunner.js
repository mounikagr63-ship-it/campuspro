const { VM } = require('vm2');

/**
 * Executes student code in a sandboxed environment.
 * Step 6: Safety Rules
 * - Stop code after 10 seconds (timeout: 10000)
 * - Limit memory to 256 MB (Note: Node.js VM limits are best handled via process flags, 
 *   but VM2 provides basic catch for infinite loops/allocation)
 * - Restrict internet/file access (builtin to VM2 default sandbox)
 */
async function executeCode(code, language = 'javascript') {
    const vm = new VM({
        timeout: 10000, 
        sandbox: {},
        eval: false,
        wasm: false,
    });

    try {
        const startTime = Date.now();
        const output = vm.run(code);
        const duration = (Date.now() - startTime) / 1000;
        
        return {
            output: output,
            duration: duration,
            success: true
        };
    } catch (err) {
        return {
            output: err.message,
            success: false,
            error: 'Execution failed or timed out'
        };
    }
}

module.exports = { executeCode };
