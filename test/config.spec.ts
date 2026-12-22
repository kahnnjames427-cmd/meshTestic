import { expect } from 'chai';
import {
  after,
  before,
  describe,
  it,
} from 'mocha';

import { DiscoverDevices } from '../src/discover';
import { ConnectedNode } from '../src/node';

const authorized = process.env.MESHTESTIC_E2E_AUTHORIZED === '1';
const devices = authorized ? await DiscoverDevices() : [];

describe('Device E2E (non-flashing)', function () {
    if (!authorized) {
        it('requires the interactive E2E runner', function () {
            this.skip();
        });
        return;
    }

    before(function () {
        expect(devices, 'No supported Meshtastic device found').to.have.length.greaterThan(0);
    });

    for (const device of devices) {
        describe(device.pio_env.toUpperCase(), function () {
            let node: ConnectedNode | undefined;

            function connectedNode(): ConnectedNode {
                if (!node) {
                    throw new Error('Device connection is not initialized');
                }
                return node;
            }

            before(async function () {
                node = new ConnectedNode(device.port, device.pio_env);
                await node.configure();
            });

            it('receives device configuration', function () {
                const activeNode = connectedNode();
                expect(activeNode.deviceConfig).to.not.be.undefined;
                expect(activeNode.myNodeInfo).to.not.be.undefined;
                expect(activeNode.metadata).to.not.be.undefined;
                expect(activeNode.nodes).to.have.length.greaterThan(0);
                expect(activeNode.channels).to.have.length.greaterThan(0);
            });

            it('sends a test message and receives a routing response', async function () {
                const activeNode = connectedNode();
                activeNode.routingPackets = [];
                await activeNode.sendText('Meshtestic E2E test message');
                const found = await activeNode.waitForRouting((packet) =>
                    packet.variant.case === 'errorReason' && packet.variant.value === 0,
                );
                expect(found, 'No successful routing response received').to.be.true;
            });

            it('sends a test waypoint and receives a routing response', async function () {
                const activeNode = connectedNode();
                activeNode.routingPackets = [];
                await activeNode.sendWaypoint(0x00002603, 32, 32);
                const found = await activeNode.waitForRouting((packet) =>
                    packet.variant.case === 'errorReason' && packet.variant.value === 0,
                );
                expect(found, 'No successful routing response received').to.be.true;
            });

            after(async function () {
                await node?.close();
            });
        });
    }
});
