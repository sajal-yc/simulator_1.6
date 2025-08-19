import { nanoid } from "nanoid";
import { activeChargingProfiles } from "./store"; // where we stored it

const mockStartTxData = {
  connectorId: 1,
  idTag: "zriTSVDyyFPMIGSw2bg1",
  meterStart: 0,
};
const mockStopTxData = {
  meterStop: 0,
  idTag: "zriTSVDyyFPMIGSw2bg1",
  txId: 121,
  reason: "Remote",
};
const mockStatusNotifData = {
  connectorId: 1,
  errorCode: "",
  status: "Available",
  timestamp: new Date().toISOString(),
};
export const cpOperations = {
  authorize: () => {
    const id = nanoid(20);
    return [2, id, "Authorize", { idTag: id }];
  },
  bootNotification: (data) => {
    const id = nanoid();
    return [
      2,
      id,
      "BootNotification",
      {
        chargePointModel: data.chargePointModel,
        chargePointVendor: data.chargePointVendor,
        chargeBoxSerialNumber: data.chargeBoxSerialNumber,
        iccid: "8991000907191142023F",
        imsi: "404701216988106",
        firmwareVersion: "TAC1Z9118606710273::V1.4.2",
        meterType: "V1",
      },
    ];
  },
  heartbeat: () => {
    const id = nanoid();
    return [2, id, "Heartbeat", {}];
  },
  meterValues: (data, isDcCharger) => {
    const id = nanoid();
    let limitWatt = 3182; // default
    const connectorId = data?.connectorId || 1;
    console.log(activeChargingProfiles, "active chargig profile in metervalue");
    
    // Apply profile limit if exists
    if (activeChargingProfiles[connectorId]?.chargingSchedule?.chargingSchedulePeriod?.length) {
        // Take first period’s limit
        const profileLimit = activeChargingProfiles[connectorId].chargingSchedule.chargingSchedulePeriod[0].limit;
        if (profileLimit) {
            if (!isDcCharger){
              let cpConfigsStr = localStorage.getItem('cpConfigs');
              let cpConfigs = JSON.parse(cpConfigsStr);

              console.log(cpConfigs, "cpconfig ==============");
              
              let voltage = cpConfigs.Voltage;
              console.log(voltage, "volatage")
              limitWatt = profileLimit * voltage
              limitWatt = Math.round(limitWatt)
              console.log(limitWatt, "limit watt");
              
            }else{
              limitWatt = profileLimit;
            }
          }
          if (profileLimit === 0){
            limitWatt = profileLimit;
        }
    }
    const sampledValue = [
      {
        value: "231.00",
        context: "Sample.Periodic",
        format: "Raw",
        measurand: "Voltage",
        phase: "L1-N",
        unit: "V",
      },
      {
        value: "13.83",
        context: "Sample.Periodic",
        format: "Raw",
        measurand: "Current.Import",
        phase: "L1",
        unit: "A",
      },
      {
        value: `${limitWatt}`,
        context: "Sample.Periodic",
        format: "Raw",
        measurand: "Power.Active.Import",
        phase: "L1",
        unit: "W",
      },
      {
        value: `${data?.kwh ?? 0}`,
        context: "Sample.Periodic",
        format: "Raw",
        measurand: "Energy.Active.Import.Register",
        unit: "Wh",
      },
      {
        value: "32",
        context: "Sample.Periodic",
        format: "Raw",
        measurand: "Current.Offered",
        unit: "A",
      }
    ];
    
    if(isDcCharger){
      const socSample = { "value": data?.socValue, "context": "Sample.Periodic", "format": "Raw", "measurand": "SoC", "unit": "A" };
      sampledValue.push(socSample);
    }

    return [
      2,
      id,
      "MeterValues",
      {
        connectorId: data?.connectorId || 1,
        transactionId: data?.transactionId || 99999,
        meterValue: [
          {
            timestamp: new Date().toISOString(),
            sampledValue
          },
        ],
      },
    ];
  },
  startTransaction: (data) => {
    const dataa = data || mockStartTxData;
    const id = nanoid();
    return [
      2,
      id,
      "StartTransaction",
      {
        connectorId: dataa.connectorId,
        idTag: dataa.idTag,
        meterStart: dataa.meterStart,
        timestamp: new Date().toISOString(),
      },
    ];
  },
  stopTransaction: (data = mockStopTxData) => {
    const dataa = data || mockStopTxData;
    const id = nanoid();
    return [
      2,
      id,
      "StopTransaction",
      {
        meterStop: dataa.meterStop ?? 0,
        idTag: dataa.idTag,
        timestamp: new Date().toISOString(),
        transactionId: dataa.txId,
        reason: dataa.reason,
      },
    ];
  },
  statusNotification: (data = mockStatusNotifData) => {
    const dataa = data || mockStatusNotifData;
    const id = nanoid();
    return [
      2,
      id,
      "StatusNotification",
      {
        connectorId: dataa.connectorId,
        errorCode: dataa.errorCode || "NoError",
        status: dataa.status,
        timestamp: dataa.timestamp || new Date().toISOString(),
      },
    ];
  },
  remoteStartTransactionConf: (id, data) => {
    return [3, id, { status: data.status }];
  },
  remoteStopTransactionConf: (id, data) => {
    return [3, id, { status: data.status }];
  },
  changeConfigurationConf: (id, data) => {
    return [3, id, { status: data.status }];
  },
  resetConf: (id, data) => {
    return [3, id, { status: data.status }];
  },
  triggerMessageConf: (id, data) => {
    return [3, id, { status: data.status }];
  },
  unlockConnectorConf: (id, data) => {
    return [3, id, { status: data.status }];
  },
  setChargingProfileConf: (id, data) => {
    return [3, id, { status: data.status }];
  },
};
