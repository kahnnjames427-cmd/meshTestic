import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import Mocha from 'mocha';

import { DiscoverDevices } from './discover';

async function main(): Promise<void> {
    if (!stdin.isTTY || !stdout.isTTY) {
        throw new Error('The hardware E2E runner requires an interactive terminal.');
    }

    const devices = await DiscoverDevices();
    if (devices.length === 0) {
        throw new Error('No supported Meshtastic devices found; nothing was flashed or changed.');
    }

    console.log('Connected devices:');
    for (const device of devices) {
        console.log(`  ${device.pio_env}: ${device.port}`);
    }
    console.log('\nThis test does not flash firmware. It sends a test text message and waypoint over the mesh.');
    console.log('Press Ctrl+C at any time to abort.');

    const rl = createInterface({ input: stdin, output: stdout });
    const abort = new AbortController();
    rl.on('SIGINT', () => abort.abort());

    let answer: string;
    try {
        answer = await rl.question('Type RUN to start, or anything else to cancel: ', {
            signal: abort.signal,
        });
    } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') {
            process.exitCode = 130;
            return;
        }
        throw error;
    } finally {
        rl.close();
    }

    if (answer.trim() !== 'RUN') {
        console.log('Cancelled. No device traffic was sent.');
        return;
    }

    process.env.MESHTESTIC_E2E_AUTHORIZED = '1';
    const mocha = new Mocha({ timeout: 15000 });
    mocha.addFile('test/config.spec.ts');
    await mocha.loadFilesAsync();

    const failures = await new Promise<number>((resolve) => {
        mocha.run(resolve);
    });
    process.exitCode = failures === 0 ? 0 : 1;
}

main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
});
