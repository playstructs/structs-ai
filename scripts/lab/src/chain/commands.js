// The same move in structsd. Inspector payloads may use protobuf enum names,
// while the message builder supplies numbers. The CLI spells enums in kebab case.
export const CLI_NET = "--node https://public.testnet.structs.network:26657 --chain-id structstestnet-111";
const FLAGS = `--from lab ${CLI_NET} --gas auto --gas-adjustment 1.5`;
const action = (name, args) => "structs_action " + JSON.stringify({ action: name, args });
const word = (v) => typeof v === "string" && v.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase());
const optional = (v) => v == null || v === "" ? [] : [v];
const coin = (c) => c?.amount && c.denom ? c.amount + c.denom : null;
const token = (v) => /^[A-Za-z0-9_.,:/-]+$/.test(v) ? String(v) : "'" + String(v).replaceAll("'", "'\\''") + "'";

// Incomplete forms and placeholders cannot supply a paste-ready command.
function command(name, args, flags = {}, mcp = null) {
  const options = [];
  for (const [key, value] of Object.entries(flags)) {
    if (value != null && value !== "") options.push(key, value);
  }
  if (!args.length || [...args, ...options].some((v) => v == null || v === "" || v === false || /[<>\n\r\0]/.test(v))) return null;
  const cli = ["structsd tx structs", name, ...options.map(token), FLAGS, "--", ...args.map(token)].join(" ");
  return { cli, mcp };
}

export function elsewhere(typeUrl, p, { startBits } = {}) {
  // The CLI accepts whole hexadecimal digits. Never start earlier than the selected bit ceiling.
  const delay = Number.isInteger(startBits) && startBits >= 4 && startBits <= 31 ? Math.floor(startBits / 4) : 3;
  const t = typeUrl.replace("/structs.structs.Msg", "");
  const a = p.operatingAmbit ?? p.ambit;
  const amb = [null, "water", "land", "air", "space"][a] ?? word(a);
  const policy = ["open-market", "guild-market", "closed-market"][p.accessPolicy ?? 0] ?? word(p.accessPolicy);
  const owner = { "--owner-id": p.ownerId };
  const id = p.structId;
  switch (t) {
    case "PlanetExplore": return command("planet-explore", [p.playerId, ...optional(p.name)], {}, p.name ? null : action("explore"));
    case "StructBuildInitiate": return command("struct-build-initiate", [p.playerId, p.structTypeId, amb, p.slot ?? 0], {},
      action("build", { struct_type: Number(p.structTypeId), ambit: amb, slot: Number(p.slot ?? 0) }));
    case "StructBuildComplete": return command("struct-build-compute", [id], { "-D": delay });
    case "StructOreMinerComplete": return command("struct-ore-mine-compute", [id]);
    case "StructOreRefineryComplete": return command("struct-ore-refine-compute", [id]);
    case "PlanetRaidComplete": return command("planet-raid-compute", [p.fleetId], { "-D": delay });
    case "StructActivate": return command("struct-activate", [id], {}, action("activate", { struct_id: id }));
    case "StructDeactivate": return command("struct-deactivate", [id], {}, action("deactivate", { struct_id: id }));
    case "FleetMove": return command("fleet-move", [p.fleetId, p.destinationLocationId], {}, action("move_fleet", { destination: p.destinationLocationId }));
    case "StructDefenseSet": return command("struct-defense-set", [p.defenderStructId, p.protectedStructId], {},
      action("defend", { defender_id: p.defenderStructId, protected_id: p.protectedStructId }));
    case "StructAttack": {
      const targets = [].concat(p.targetStructId || []);
      return command("struct-attack", [p.operatingStructId, targets.join(","), p.weaponSystem], {},
        targets.length === 1 ? action("attack", { attacker_id: p.operatingStructId, target_id: targets[0], weapon: p.weaponSystem }) : null);
    }
    case "AgreementOpen": return command("agreement-open", [p.providerId, p.duration, p.capacity], owner);
    case "AgreementClose": return command("agreement-close", [p.agreementId]);
    case "AgreementCapacityIncrease": return command("agreement-capacity-increase", [p.agreementId, p.capacityIncrease]);
    case "AgreementDurationIncrease": return command("agreement-duration-increase", [p.agreementId, p.durationIncrease]);
    case "AllocationCreate": return command("allocation-create", [p.sourceObjectId, p.power], {
      "--allocation-type": ["static", "dynamic", "automated", "provider-agreement"][p.allocationType ?? 0] ?? word(p.allocationType),
      "--controller": p.controller });
    case "AllocationDelete": return command("allocation-delete", [p.allocationId]);
    case "SubstationCreate": return command("substation-create", [p.owner, p.allocationId]);
    case "SubstationAllocationConnect": return command("substation-allocation-connect", [p.allocationId, p.destinationId]);
    case "SubstationPlayerConnect": return command("substation-player-connect", [p.substationId, p.playerId]);
    case "ProviderCreate": return command("provider-create", [p.substationId, coin(p.rate), policy,
      p.providerCancellationPenalty, p.consumerCancellationPenalty, p.capacityMinimum, p.capacityMaximum, p.durationMinimum, p.durationMaximum],
      { ...owner, "--rate-capacity": p.rateCapacity || "1" });
    case "ProviderUpdateAccessPolicy": return command("provider-update-access-policy", [p.providerId, policy]);
    case "ProviderDelete": return command("provider-delete", [p.providerId], { "--batch-size": p.batchSize });
    case "ProviderWithdrawBalance": return command("provider-withdraw-balance", [p.providerId, ...optional(p.destinationAddress)]);
    case "ReactorInfuse": return command("reactor-infuse", [p.validatorAddress, coin(p.amount)], { ...owner, "--delegator-address": p.delegatorAddress });
    case "StructMove": return command("struct-move", [id, ({ 2: "planet", 9: "fleet" })[p.locationType] || p.locationType, amb, p.slot ?? 0]);
    case "StructGeneratorInfuse": return command("struct-generator-infuse", [id, p.infuseAmount]);
    case "AddressRegister": return command("address-register", [p.playerId, p.address, p.proofPubKey, p.proofSignature, p.permissions]);
    case "AddressRevoke": return command("address-revoke", [p.address], { "--priority-denoms": p.priorityDenoms?.join(",") });
    case "PermissionSetOnAddress": return command("permission-set-on-address", [p.address, p.permissions]);
    case "PermissionGrantOnAddress": return command("permission-grant-on-address", [p.address, p.permissions]);
    default: return null;
  }
}
