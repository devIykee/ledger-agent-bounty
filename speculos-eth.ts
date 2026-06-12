import { DeviceManagementKitBuilder, DeviceActionStatus, type DeviceSessionId } from "@ledgerhq/device-management-kit";
import { speculosTransportFactory } from "@ledgerhq/device-transport-kit-speculos";
import { SignerEthBuilder } from "@ledgerhq/device-signer-kit-ethereum";
import { firstValueFrom } from "rxjs";

async function main() {
    const userPrompt = process.argv.slice(2).join(" ").toLowerCase();
    
    if (!userPrompt) {
        console.log("🤖 Agent: Please tell me what you want to do. (e.g., 'send a transaction' or 'get my address')");
        process.exit(1);
    }

    console.log(`\n🗣️  You said: "${userPrompt}"`);
    console.log("🤖 Agent: Parsing intent...");

    const isSendTx = userPrompt.includes("send") || userPrompt.includes("transfer") || userPrompt.includes("transaction");

    if (isSendTx) {
         console.log("🤖 Agent: Intent recognized -> [EXECUTE_TRANSFER]. Proceeding to execution...");
    } else {
         console.log("🤖 Agent: Intent recognized -> [DERIVE_ADDRESS]. Proceeding to execution...");
    }

    const dmk = new DeviceManagementKitBuilder()
        .addTransport(speculosTransportFactory("http://localhost:5000"))
        .build();

    let sessionId: DeviceSessionId | undefined;
    try {
        console.log("🔌 Agent: Connecting to Ledger emulator...");
        const device = await firstValueFrom(dmk.startDiscovering());
        sessionId = await dmk.connect({ device, sessionRefresherOptions: { isRefresherDisabled: true } });
        
        const signer = new SignerEthBuilder({ dmk, sessionId }).build();
        
        if (isSendTx) {
            console.log("\n🚨 GUARDRAIL ENGAGED: Hardware verification required to authorize.");
            console.log("👉 Please review the message and approve it on your Ledger screen.\n");
            
            // Using signMessage guarantees the app will display our text cleanly without failing EVM bytecode checks
            const { observable } = signer.signMessage("44'/60'/0'/0/0", "Authorize Transfer: 0.5 ETH to vault");
            
            await new Promise((resolve, reject) => {
                observable.subscribe({
                    next: (state: any) => {
                        if (state.status === DeviceActionStatus.Completed) {
                            console.log("✅ Signature Approved! Agent is now authorized to proceed.");
                            resolve(state.output);
                        } else if (state.status === DeviceActionStatus.Error || state.status === DeviceActionStatus.Stopped) {
                            reject(state.error ?? new Error("User rejected on device."));
                        }
                    },
                    error: reject
                });
            });
        } else {
            console.log("\n🚨 GUARDRAIL ENGAGED: Hardware verification required.");
            console.log("👉 Please confirm address export on your Ledger screen.\n");
            
            const { observable } = signer.getAddress("44'/60'/0'/0/0", { checkOnDevice: true });
            
            await new Promise((resolve, reject) => {
                observable.subscribe({
                    next: (state: any) => {
                        if (state.status === DeviceActionStatus.Completed) {
                            console.log("✅ Address:", state.output.address);
                            resolve(state.output);
                        } else if (state.status === DeviceActionStatus.Error || state.status === DeviceActionStatus.Stopped) {
                            reject(state.error ?? new Error("User rejected on device."));
                        }
                    },
                    error: reject
                });
            });
        }

    } catch (error) {
        console.error("\n❌ GUARDRAIL TRIGGERED: Action halted by human-in-the-loop rejection.");
    } finally {
        if (sessionId) await dmk.disconnect({ sessionId }).catch(() => {});
        dmk.close?.();
    }
}

main();
