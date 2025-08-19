import { Ocpp16Schemas } from "ocpp-standard-schema";
import Ajv from "ajv";
import addFormats from "ajv-formats";
const ajv = new Ajv();
addFormats(ajv);

export const validateMessage = (schemaName, json) => {
  let schema;

  switch (schemaName) {
    case "BootNotificationResponse":
      schema = Ocpp16Schemas.BootNotificationResponse;
      break;
    case "StartTransactionResponse":
      schema = Ocpp16Schemas.StartTransactionResponse;
      break;
    case "StopTransactionResponse":
      schema = Ocpp16Schemas.StopTransactionResponse;
      break;
    case "MeterValuesResponse":
      schema = Ocpp16Schemas.MeterValuesResponse;
      break;
    case "StatusNotificationResponse":
      schema = Ocpp16Schemas.StatusNotificationResponse;
      break;
    case "HeartbeatResponse":
      schema = Ocpp16Schemas.HeartbeatResponse;
      break;
    case "RemoteStartTransactionRequest":
      schema = Ocpp16Schemas.RemoteStartTransactionRequest;
      break;
    case "RemoteStopTransactionRequest":
      schema = Ocpp16Schemas.RemoteStopTransactionRequest;
      break;
    case "MeterValuesRequest":
      schema = Ocpp16Schemas.MeterValuesRequest;
      break;
    case "AuthorizeResponse":
      schema = Ocpp16Schemas.AuthorizeResponse;
      break;  
    case "ChangeConfigurationRequest":
      schema = Ocpp16Schemas.ChangeConfigurationRequest;
      break;
    case "ResetRequest":
      schema = Ocpp16Schemas.ResetRequest;
      break;
    case "TriggerMessageRequest":
      schema = Ocpp16Schemas.TriggerMessageRequest;
      break;
    case "UnlockConnectorRequest":
      schema = Ocpp16Schemas.UnlockConnectorRequest;
      break;
    case "SetChargingProfileRequest":
      schema = Ocpp16Schemas.SetChargingProfileRequest

    default:
      console.error("Unknown schema name: " + schemaName);
  }

  if (schema) {
    const validate = ajv.compile(schema);
    const result = validate(json);
    if (!result) {
      console.error(validate.errors);
      return { isValid: result, errorMsg: validate?.errors[0]?.message };
    }
    console.log(validate.errors);
    return { isValid: result, errorMsg: null };
  }

  return {
    isValid: false,
    errorMsg: "Schema not found to validate the message",
  };
};
