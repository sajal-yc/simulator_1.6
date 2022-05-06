import { writable } from "svelte/store";

export const cpSettingsModalVisible = writable(false);
export const logs = writable([]);

export const defaultCpConfigs = {
  AllowOfflineTxForUnknownId: true,
  AuthorizationCacheEnabled: false,
  AuthorizeRemoteTxRequests: true,
  ConnectionTimeOut: 300,
  HeartbeatInterval: 60,
  MeterValueSampleInterval: 10,
  NumberOfConnectors: 1,
};

export const defaultCpInfo = {
  chargePointModel: "CPSimulator-1.0",
  chargePointVendor: "CpSimulator",
  chargeBoxSerialNumber: "SIMULATOR0001",
};

export const cpInfo = writable(defaultCpInfo);

export const cpConfigs = writable(defaultCpConfigs);

export const chargerState = writable({
  status: "Available",
});

export const connectorsState = writable([
  {
    status: "Available",
    id: 1,
  },
]);

export const activeTransactions = writable([]);

export const messages = writable([]);
