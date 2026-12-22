# README

### End-to-End Tests

The default `pnpm test` run is safe for CI and does not require connected hardware. Hardware E2E tests are opt-in and test supported, already-flashed devices from [`devices.json`](devices.json).

Run them from an interactive terminal:

```sh
pnpm install
pnpm run test:e2e
```

The runner lists detected devices and requires you to type `RUN` before proceeding. The tests read device configuration and send a test text message and waypoint over the mesh; they do not build or flash firmware. Use dedicated test devices and a test mesh, since other mesh users may receive the test traffic. Press **Ctrl+C** at any time to abort; test teardown closes the active serial connection.

