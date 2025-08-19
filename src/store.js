import { writable } from "svelte/store";

export const cpSettingsModalVisible = writable(false);
export const logs = writable([]);

export const defaultCpConfigs = {
  ConnectionTimeOut: 360,
  HeartbeatInterval: 60,
  MeterValueSampleInterval: 10,
  NumberOfConnectors: 1,
  Capacity: 30,
  Voltage: 231,
  EVLoad: 30,
  InitialSoC: 0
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
    isEVConnected: false,
  },
]);

export const remoteTransactionRequests = writable([]);


export const isDcCharger = writable(false);

export const rejectTxnEnabled = writable(false);

export const activeChargingProfiles = {};


export const activeTransactions = writable([]);

export const messages = writable([]);
