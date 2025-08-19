<script>
	import { nanoid } from 'nanoid'
	import MdSettings from 'svelte-icons/md/MdSettings.svelte'
	import { onMount } from 'svelte';
	import FaviconNotification from 'favicon-notification'
	import Switch from "svelte-switch";

	import {validateMessage} from "./ocppMsgValidator";
	import {cpOperations} from './ocppSampleData.js';
	import {
		 cpSettingsModalVisible,
		 cpInfo,
		 messages,
		 cpConfigs,
		 chargerState,
		 connectorsState,
		 activeTransactions,
		 isDcCharger,
		 remoteTransactionRequests,
		 rejectTxnEnabled,
		 activeChargingProfiles
	} from './store.js';
	import MdSend from 'svelte-icons/md/MdSend.svelte';
	import MdEdit from 'svelte-icons/md/MdEdit.svelte'

	import ChargerSettingsModal from './ChargerSettingsModal.svelte'
	import {dashboardImageBase64, supportedConfigurations} from './constants'
	import {Timer} from './utils.js'
	import ConnectorStatuses from './ConnectorStatuses.svelte'
	import LogsDisplay from './LogsDisplay.svelte'
	export let wsUrl = "";
	export let chargerName = "";
	export let isWsConencted = false;
	export let sendInputValue = '';
	let cpInfoData;
	let cpConfigsData;
	let allMessages;
	let chargerStateData;
	let connectorsStateData;
	let isDcChargerData;
	let rejectTxnEnabledData;
	let activeTransactionsData;
	let remoteTransactionRequestsData;
	let logs = [];
	let lastMsgSentTime;
	const chargerPrefixText = "YOSIMUL";

	const unsubscribe = cpInfo.subscribe(value => {
		cpInfoData = value;
	});

	const unsubscribeRemoteTrxReq = remoteTransactionRequests.subscribe(value => {
		remoteTransactionRequestsData = value;
	});


	const unsubscribeCpConfigs = cpConfigs.subscribe(value => {
		cpConfigsData = value;
	});

	const unsubscribeIsDcCharger = isDcCharger.subscribe(value => {
		isDcChargerData = value;
	});

	const unsubscriberejectTxnEnabled = rejectTxnEnabled.subscribe(value => {
		rejectTxnEnabledData = value;
	});

	const unsubscribeMessages = messages.subscribe(value => {
		allMessages = value;
	});

	const unsubscribeChargerState = chargerState.subscribe(value => {
		chargerStateData = value;
	});

	const unsubscribeConnectorsState = connectorsState.subscribe(value => {
		connectorsStateData = value;
	});
	const unsubscribeActiveTx = activeTransactions.subscribe(value => {
		activeTransactionsData = value;
	});

	let socket;
	let lastKwhValue;
	let intervalFunctions = []

	const log = (entry) => {
		let id;

		if(entry.is_ocpp_msg){
			try{
				const msg = JSON.parse(entry.message);
				if(msg[0] === 2){
					const ocppMsgId = msg[1];
					id = ocppMsgId
				} else{
					id = nanoid()
				}
			} catch(error){
				id = nanoid();
			}
		} else{
			id = nanoid(20)
		}

		const newLogEntry = {...entry, id, isFormated: false, timestamp: new Date().toLocaleString(),};
		logs = [newLogEntry, ...logs]

		return newLogEntry;
	}
	const updateLog = (data) => {
		const logIndex = logs.findIndex(log => log.id === data.id)
		logs[logIndex] = data;
	}
	const sendMsg = (msg) =>{
		try {
			lastMsgSentTime = new Date().getTime();
			socket.send(JSON.stringify(msg));
			messages.update(oldMsgs => [msg, ...oldMsgs]);
			
			log({
				type: "info",
				from: "charger",
				is_ocpp_msg: true,
				message: JSON.stringify(msg,null,'\t')
			})
		} catch (e) {
			socket.send(msg);
			log({
				type: "info",
				from: "charger",
				is_ocpp_msg: true,
				message: msg
			})
		}
	
	}
	const setSendInputValue = (value) => {
		sendInputValue = JSON.stringify(value,null,'\t');
	}
	const getHeartbeatPayload = (data) => {
		return cpOperations.heartbeat(data);
	}
	const getBootPayload = (data) => {
		const { chargePointModel, chargePointVendor} = cpInfoData;
		const additionalData = {chargePointModel, chargePointVendor, chargeBoxSerialNumber: `${chargerPrefixText}${chargerName}` };
		return cpOperations.bootNotification({...data, ...additionalData});
	}
	const getAuthPayload = (data) => {
		return cpOperations.authorize(data);
	}
	const getStartTxPayload = (data) => {
		return  cpOperations.startTransaction(data);
	}
	const getStopTxPayload = (data) => {
		return  cpOperations.stopTransaction(data);
	}
	const getStatusNotifPayload = (data) => {
		return  cpOperations.statusNotification(data);
	}
	const getMeterValuesPayload = (data, isDcCharger) => {
		return  cpOperations.meterValues(data, isDcCharger);
	}
	const sendHeartbeatRequest = (data) => {
		 sendMsg(getHeartbeatPayload(data))
	}
	const sendBootRequest = (data) => {
		 sendMsg(getBootPayload(data))
	}
	const sendAuthRequest = (data) => {
		 sendMsg(getAuthPayload(data))
	}
	const sendStartTxRequest = (data) => {
		 sendMsg(getStartTxPayload(data))
	}
	const sendStopTxRequest = (data) => {
		 sendMsg(getStopTxPayload(data))
	}
	const sendStatusNotifRequest = (data) => {
		 sendMsg(getStatusNotifPayload(data))
	}
	const sendMeterValuesRequest = (data) => {
		 sendMsg(getMeterValuesPayload(data, isDcChargerData))
	}
	const sendErrorMessage = (id) => {
		 const message = [4, id, "InternalError", "", {}]
		 sendMsg(message)
	}
	const updateConnectorStateAndSendStatus = (data) => {
		connectorsState.update(connectors => {
			const connector = connectors.find(connector => {
				return connector.id === data.connectorId;
			});
			connector.status = data.status;
			return connectors;
		});

		sendStatusNotifRequest(data)
	}

	function handleSubmit() {
		if(isWsConencted){
			socket.close();
		}else{
			const wsChargerUrl = `${wsUrl}/${chargerPrefixText}${chargerName}`;
			socket = new WebSocket(wsChargerUrl, ["ocpp1.6"]);
			socket.addEventListener('open', function (event) {
				isWsConencted = true
				FaviconNotification.add();
				log({
					type: "info",
					from: "ℹ️",
					message: `✅ Connection established ${wsUrl}`
				})

				sendBootRequest();
			});
			socket.addEventListener('close', function (event) {
				isWsConencted = false
				FaviconNotification.remove();
				if(event.code === 1006){
					log({
						type: "error",
						from: "ℹ️",
						message: `❌ Not able to connect ${wsUrl}`
					})
				}else{
					log({
						type: "info",
						from: "ℹ️",
						message: `✅ Connection closed ${wsUrl}`
					})
				}
				
			});
			socket.addEventListener('error', function (event) {
				console.log({event}, 'error')
				isWsConencted = false
			});
			socket.addEventListener('message', function (event) {
				const logData = log({
					type: "info",
					from: "server",
					message: event.data,
				})
				handleMsgFromCentralSystem(event.data, logData);
			});
		}
	}

	const startHeartBeatInterval = () => {
		const heartBeatTimer = new Timer(() => {
			const currentTime = new Date().getTime();
			if(currentTime - lastMsgSentTime > cpConfigsData.HeartbeatInterval * 1000){
				sendHeartbeatRequest()
			}else{
				heartBeatTimer.reset()
			}
		}, cpConfigsData.HeartbeatInterval * 1000);
		heartBeatTimer.start();
		intervalFunctions.push({
			id: "heartbeat",
			function: heartBeatTimer
		})
	}


	$: handleHeartbeatChange(cpConfigsData.HeartbeatInterval);

	const handleHeartbeatChange = (newInterval) => {
		const heartBeatInterval =  intervalFunctions.find(intervalFunc => intervalFunc.id === "heartbeat");

		if(heartBeatInterval)
			heartBeatInterval.function.reset(newInterval);
	}

	const handleRemoteRequest = (remoteTxRequest) => {
		const idTag = remoteTxRequest.idTag;
		const connectorId= remoteTxRequest.connectorId;

		// Step 1 Post Preparing and Pre Charging Status
		const preChargingStatuses = ["SuspendedEV", "SuspendedEVSE"];
		const randomPreChargingStatus = preChargingStatuses[Math.floor(Math.random() * preChargingStatuses.length)];
		const statusData = {
			connectorId: connectorId,
			status: randomPreChargingStatus,
		}

		updateConnectorStateAndSendStatus(statusData);

		// Step 2 Final Charging Status
		updateConnectorStateAndSendStatus({
			connectorId: connectorId,
			status: "Charging",
		})

		
		// Step 3 Send start tx request
		const meterStart = 0;
		sendStartTxRequest({connectorId, idTag, meterStart});


		// Step 4 Remove tx from queue
		remoteTransactionRequests.update(requests => {
			return requests.filter(req => req.connectorId !== connectorId)
		})
		
	}

	const getConnectorState = (id) => {
		return connectorsStateData.find(connector => {
			return connector.id === id;
		});
	}


	const startSendingMeterValues = (txId) => {
		// Step 4 Start Sending Meter Values
		const activeTx = activeTransactionsData.find(activeTx => {
			return activeTx.id === txId;
		});
		const meterValuesTimer = new Timer(() => {
					const secondsPassed = ((new Date().getTime() - activeTx.startTime) / 1000).toFixed();

					const chargerCapacity = cpConfigsData.Capacity ?? 30;
					const initialEVSoc =  cpConfigsData.InitialSoc ?? 1;
					const EVCapacity =  cpConfigsData.EVLoad ?? 30;
			
					const perSecondCapacity = Math.ceil(chargerCapacity * 1000 / 3600);
					const whDelivered = secondsPassed * perSecondCapacity;
					const EVLoadWh = EVCapacity * 1000;
					const socValue = Math.ceil((whDelivered / EVLoadWh) * 100) + initialEVSoc;
					lastKwhValue = whDelivered;

					/* 
					 * On EV Fully Charged
					 * Send SuspendedEV status to CPO
					 * Stop sending meter values
					 */
					if(socValue >= 99 && isDcChargerData){

						// Sending last meter values
						sendMeterValuesRequest({
							connectorId: activeTx.connectorId,
							kwh: lastKwhValue,
							transactionId: txId,
							socValue: "99" 
						})

						
						updateConnectorStateAndSendStatus({
							connectorId: connectorId,
							status: "SuspendedEV",
						})
						intervalFunctions.forEach(intervalObj => {
							if(intervalObj.id === `meterValues-${txId}`){
								try{
									intervalObj.function.stop()
								}catch(error){
									clearTimeout(intervalObj.function)
								}
							}
						})
					} else{
						sendMeterValuesRequest({
							connectorId: activeTx.connectorId,
							kwh: lastKwhValue,
							transactionId: txId,
							socValue: Math.floor(socValue).toString() 
						})
					}
			}, cpConfigsData.MeterValueSampleInterval * 1000);
		meterValuesTimer.start();
		intervalFunctions.push({
			id: `meterValues-${txId}`,
			function: meterValuesTimer
		})
	}


	const handleMsgFromCentralSystem = (msg, receviedMsgLogData) => {
		console.log(receviedMsgLogData, "recieved msg form central system")
		try {
			const receivedMsg = JSON.parse(msg);
			const receivedMsgType = receivedMsg[0];
			console.log(receivedMsg, "recived message")
			console.log(receivedMsgType, "recived message type")
			/*
			 * Message Types
			 * 2 - Call
			 * 3 - CallResult
			 * 4 - CallError
			 */

			if(receivedMsgType == 2){
				const receivedMsgPayload = receivedMsg[3];
				const receivedMsgName = receivedMsg[2];
				const {isValid, errorMsg} = validateMessage(`${receivedMsgName}Request`, receivedMsgPayload);
				console.log(isValid, errorMsg, "isvalid error msg")
				
				if(isValid){
					const replyToId = receivedMsg[1];
					const receivedMsgName = receivedMsg[2];
					const receivedMsgPayload = receivedMsg[3];
					
					if(receivedMsgName === 'RemoteStartTransaction'){
						
						const connectorId = receivedMsgPayload.connectorId || 1;

						
						let isConnectorAvailable = false;
						const connector = getConnectorState(connectorId);

						const validStartChargingStatus = ['Available', 'Preparing', "Finishing"];

						if(connector && validStartChargingStatus.includes(connector.status)){
							isConnectorAvailable = true;
						}

						// Send Confirmation
						const responseData = {status: isConnectorAvailable && !rejectTxnEnabledData ? "Accepted" : "Rejected"}
						sendMsg(cpOperations.remoteStartTransactionConf(replyToId, responseData))

						// Send StartTransaction call
						if(isConnectorAvailable){
							remoteTransactionRequests.update(value => {
								const data = {
									connectorId: connectorId,
									idTag: receivedMsgPayload.idTag,
								}
								return [...value, data]
							});

							updateConnectorStateAndSendStatus({
								connectorId: connectorId,
								status: "Preparing",
							})
						}
						
					}

					if(receivedMsgName === 'RemoteStopTransaction'){
						const txId = receivedMsgPayload.transactionId;
						const activeTranaction = activeTransactionsData.find(transaction => transaction.id === txId);

						sendMsg(cpOperations.remoteStopTransactionConf(replyToId, {status: activeTranaction ? "Accepted" : "Rejected"}))


						if(activeTranaction){
							handleTxStop(activeTranaction, 'Remote');
						}
					}

					if(receivedMsgName === 'ChangeConfiguration'){

						const configName = receivedMsgPayload.key;
						
						if(!supportedConfigurations.includes(configName)){
							sendMsg(cpOperations.changeConfigurationConf(replyToId, {status: "NotSupported"}))
							return;
						}

						if(supportedConfigurations.includes(configName)){
							if(configName === 'NumberOfConnectors'){
								sendMsg(cpOperations.changeConfigurationConf(replyToId, {status: "Rejected"}))
								return;
							}

							const configValue = receivedMsgPayload.value;
							cpConfigs.update(config => {
								config[configName] = configValue;
								return config;
							})
							
							sendMsg(cpOperations.changeConfigurationConf(replyToId, {status: "Accepted"}))
						}
							
					}

					if(receivedMsgName === 'Reset'){
						const resetType = receivedMsgPayload.type;
						sendMsg(cpOperations.resetConf(replyToId, {status: resetType === "Soft" ? "Accepted" : "Rejected"}))
					}

					if(receivedMsgName === 'UnlockConnector'){
						const connectorId = receivedMsgPayload.connectorId;
						const connector = getConnectorState(connectorId);

						const activeTranaction = activeTransactionsData.find(tx => tx.connectorId === connectorId);
						if(activeTranaction){
							handleTxStop(activeTranaction, 'UnlockCommand');
						}

						sendMsg(cpOperations.unlockConnectorConf(replyToId, {status: connector ? "Unlocked" : "UnlockFailed"}))
					}
					if (receivedMsgName == "SetChargingProfile"){
						const connectorId = receivedMsgPayload.connectorId || 1
						const csChargingProfiles = receivedMsgPayload.csChargingProfiles

						// Basic validation: check that required fields exist
						// let status = "Accepted";
						// Add more validation as needed (for example, OCPP spec compliance)
						
						// Optionally, store the profile (e.g., in a store or a variable)
						// Example: You could have a `chargingProfiles` store/array/object per connector
						// chargingProfiles[connectorId] = csChargingProfiles;
						activeChargingProfiles[connectorId] = csChargingProfiles;
						// Reply to CSMS
						sendMsg(cpOperations.setChargingProfileConf(replyToId, { status: "Accepted" }));
						
						// Log the event for UI or debugging
						
						log({
							type: "info",
							from: "charger",
							message: `SetChargingProfile received for connector ${connectorId}: ${JSON.stringify(csChargingProfiles, null, '\t')}`,
							is_ocpp_msg: true
						});
					}
					if(receivedMsgName === 'TriggerMessage'){
						const {requestedMessage, connectorId} = receivedMsgPayload;
						if(requestedMessage === "StatusNotification"){
							sendMsg(cpOperations.triggerMessageConf(replyToId, {status: "Accepted"}))
							if(connectorId ){
								const connector = connectorsStateData.find(connector => connector.id === connectorId);
								sendStatusNotifRequest({
										connectorId: connector.id,
										status: connector.status,
									})
							}else{
								// send charger status
								sendStatusNotifRequest({
									connectorId: 0,
									status: chargerStateData.status,
								})

								// send all connectors status
								connectorsStateData.find(connector => {
									sendStatusNotifRequest({
										connectorId: connector.id,
										status: connector.status,
									})
								});
								
							}
						} else{
							sendMsg(cpOperations.triggerMessageConf(replyToId, {status: "Rejected"}))
						}
					}
				}else{
					receviedMsgLogData.errorMsg = errorMsg;
					updateLog(receviedMsgLogData);
				}
			}

			else if(receivedMsgType == 3){
				const receivedMsgId = receivedMsg[1];
				const receivedMsgPayload = receivedMsg[2];
				const originMessage = allMessages.find(msg => {
					if(msg[1] === receivedMsg[1] && msg[0] === 2){
						return msg;
					}
				});

				if(originMessage){
					const originMessageName = originMessage[2];
					const originMessagePayload = originMessage[3];

					const {isValid, errorMsg} = validateMessage(`${originMessageName}Response`, receivedMsgPayload);
					const logData = logs.find(log => log.id === receivedMsgId);
					
					
					if(isValid){
						logData.replyId = receivedMsgId;
						
						if(originMessageName === 'BootNotification'){

							const heartbeatInterval = receivedMsgPayload.interval;
							const status = receivedMsgPayload.status;

							if(status === "Accepted"){
								// Update heartbeat interval time
								cpConfigs.update(value => {
									value.HeartbeatInterval = heartbeatInterval;
									return value;
								});

								// Send Status of the charger and all of the connectors
								sendStatusNotifRequest({
									connectorId: 0,
									status: chargerStateData.status,
								})

								connectorsStateData.forEach(connector => {
									sendStatusNotifRequest({
										connectorId: connector.id,
										status: connector.status,
									})
								});

								// Start sending heartbeats in defined intervals
								startHeartBeatInterval();
							}
						}
						if(originMessageName === 'Heartbeat'){
							// Update the charger time with the currentTime
						}
						if(originMessageName === 'StatusNotification'){
							// No action required
						}
						if(originMessageName === 'StartTransaction'){
							const {status} = receivedMsgPayload.idTagInfo;
							const connectorId = originMessagePayload.connectorId;
							const txId = receivedMsgPayload.transactionId;
							if(status === "Accepted"){
								// Step 1 Create tx entry
								activeTransactions.update(value => {
									const data = {
										connectorId: connectorId,
										id: txId,
										startTime: new Date().getTime(),
									}
									return [...value, data]
								})

								startSendingMeterValues(txId);
							}
						}
						if(originMessageName === 'StopTransaction'){
							// No action required
						}
						if(originMessageName === 'MeterValues'){
							// No action required
						}
						if(originMessageName === 'Authorize'){
							// Start/Stop Transaction if authorized
							const {status} = receivedMsgPayload.idTagInfo;

							if(status === "Accepted"){
								// Check if the transaction is already started then stop the transaction
								// else start the transaction if available
							}

						}
						
					}
					else{
						receviedMsgLogData.errorMsg = errorMsg;
						sendErrorMessage(receivedMsgId);
					}

				}

			} 

		} catch (error) {
			receviedMsgLogData.errorMsg = "Invalid JSON Message";
			console.log({error})
		}
	}

	const sendMessage = () => {
		if(sendInputValue){
			try {
				const msg = JSON.parse(sendInputValue);
				sendMsg(msg);
			} catch (e) {
				sendMsg(sendInputValue);
			}
			sendInputValue = ''
		}
	}

	const showModal = () => {
		cpSettingsModalVisible.set(true);
	}

	const clearIntervalFunctions = () => {
		intervalFunctions.forEach(intervalObj => {
			try{
				intervalObj.function.stop()
			}catch(error){
			 clearTimeout(intervalObj.function)
			}
		})
	}

	$: {

		console.log("isDC", isDcChargerData)
		console.log("RejectTxn", rejectTxnEnabledData)
		console.log("active txn data", activeTransactionsData)
		console.log("remote txn data", remoteTransactionRequestsData)
		console.log("activeChargingProfiles", activeChargingProfiles)

		if(!isWsConencted){
			clearIntervalFunctions();
		}
	}


	const getAndSetLocalStorageData = () => {
		const localStorageWsUrl = localStorage.getItem('wsUrl');
		const localStorageChargerName = localStorage.getItem('chargerName');
		const localStorageCpConfigs = localStorage.getItem('cpConfigs');

		if(localStorageCpConfigs && Object.keys(JSON.parse(localStorageCpConfigs)).length){
			cpConfigs.set(JSON.parse(localStorageCpConfigs));
		}

		if(localStorageWsUrl)
		wsUrl = localStorageWsUrl;

		if(localStorageChargerName)
		chargerName = localStorageChargerName;
	}

	onMount(async () => {
		FaviconNotification.init({
			color: '#215ef4',
			url: './favicon.png',
		});
		getAndSetLocalStorageData();

		
	});


	const handleWsUrlChange = () => {
		localStorage.setItem('wsUrl', wsUrl);
	}

	const handleChargerNameChange = () => {
		localStorage.setItem('chargerName', chargerName);
	}

	const startConnectionTimeOut = (connectorId) => {
		const connectionTimeOut = setTimeout(() => {
			updateConnectorStateAndSendStatus({
					connectorId,
					status: "Available",
				})	
		}, cpConfigsData.ConnectionTimeOut * 1000);
		intervalFunctions.push({
			id: "connectionTimeOut",
			function: connectionTimeOut
		})	
	}

	const clearConnectionTimeOut = () => {
		const connectionTimeOut =  intervalFunctions.find(intervalFunc => intervalFunc.id === "connectionTimeOut");
		clearTimeout(connectionTimeOut?.function);
	}


	const handleTxStop = (txData, reason) => {
		const {id: txId} = txData;
		// Step 1 Remove tx entry from activeTxs
		const transcation = activeTransactionsData.find(transaction => transaction.id === txId);
		activeTransactions.update(value => {
			const newValue = value.filter(tx => tx.id !== txId);
			return newValue;
		})

		// Step 2 stop sending meterValues 
		const meterValuesIntervalFunc = intervalFunctions.find(intervalFunc => intervalFunc.id === `meterValues-${txId}`);
		meterValuesIntervalFunc?.function.stop();


		// Step 3 send stopTransaction call
		const meterStop = lastKwhValue ? lastKwhValue + 80 : 0;
		sendStopTxRequest({meterStop, txId, reason});
		lastKwhValue = 0;

		// Step 4 change connector status to finishing
		updateConnectorStateAndSendStatus({
			connectorId: transcation.connectorId,
			status: "Finishing",
		})
	}

	const handleDcModeToggle = (event) => {
		const isDcModeOn = event.detail.checked;
		isDcCharger.set(isDcModeOn)
	}

	const handleRejectTxnEnabledToggle = (event) => {
		const rejectTxnEnabledOn = event.detail.checked;
		rejectTxnEnabled.set(rejectTxnEnabledOn)
	}


	const handleEVConnectionSwitch = (event, connectorId = 1) => {
		const isEVConnected = event.detail.checked;
		
		connectorsState.update(connectors => {
			const connector = connectors.find(connector => {
				return connector.id === connectorId;
			});
			connector.isEVConnected = isEVConnected;
			return connectors;
		});


		if(isEVConnected){
			const connector = connectorsStateData.find(connector => {
				return connector.id === connectorId
			});

			
			if(!connector){
				return;
			}

			if(connector.status !== "Preparing"){
				updateConnectorStateAndSendStatus({
					connectorId,
					status: "Preparing",
				})	
			}
			
			const remoteTxRequest = remoteTransactionRequestsData.find(tx => {
				return tx.connectorId === connectorId
			});

			if(remoteTxRequest){
				handleRemoteRequest(remoteTxRequest);
				// clearConnectionTimeOut();
				return;
			}
			// startConnectionTimeOut(connectorId);
		} else{
			clearConnectionTimeOut();
			updateConnectorStateAndSendStatus({
				connectorId,
				status: "Available",
			})
			const activeTx = activeTransactionsData.find(tx => {
				return tx.connectorId === connectorId
			});

			if(activeTx){
				handleTxStop(activeTx, "EVDisconnected")
			}
		}
	}

	$: wsChargerUrl = `${wsUrl}/${chargerPrefixText}${chargerName}`;
	$: connector1State = connectorsStateData.find(connector => {
		return connector.id === 1
	});

	console.log("@@@@@ Helloo")

</script>

<svelte:head>
	<title>YoSimulator {`- ${chargerPrefixText}${chargerName}`}</title>
</svelte:head>

<main>
	<ChargerSettingsModal />
	<header>
		<div class="header-left">
			<form class="ws-link-bar" on:submit|preventDefault={handleSubmit}>
				<input bind:value={wsUrl} on:input={handleWsUrlChange} placeholder="ws://<endpoint>:<port>" readonly={isWsConencted}>
				<span style="color:#fff; margin-right: 3px">/{chargerPrefixText}</span>
				<input style="flex: 0 auto" bind:value={chargerName} on:input={handleChargerNameChange} placeholder="00001" readonly={isWsConencted}>
				<button class="btn-primary" >{isWsConencted ? 'Close' : 'Open'}</button>
			</form>
		</div>
		<div class="header-right">
			<ConnectorStatuses />
			<button  on:click={showModal} class="icon no-btn-style">
				<MdSettings/>
			</button>
		</div>
	</header>
	<section>
		<div class="content-wrapper">
			{#if isWsConencted || logs.length}
				<LogsDisplay logs={logs} />
			{/if}

			{#if !isWsConencted && !logs.length }
				<div class="dashboard-welcome-screen">
					<img src={dashboardImageBase64} alt="background image" style="max-width: 300px" /> <br/>
					<h1 style="margin-bottom: 5px">CP Simulator</h1>
					{#if wsUrl}
						<div style="margin-top: 0">{wsChargerUrl}</div>
					{:else}
						<div style="margin-top: 0">Enter central system websocket url.</div>
					{/if}
				</div>
			{/if}
		</div>
	</section>
	<sidebar class="ws-actions-sidebar">
		
		{#each connectorsStateData as connector, i}
			<div class="ev-connect-switch">
				<div>EV Connected (CON {connector.id})</div>
				<Switch on:change={(event) => handleEVConnectionSwitch(event, connector.id)} checked={connector.isEVConnected} onColor="#215ef4"/>
			</div>
		{/each}

		<div class="ev-connect-switch">
			<div>DC Mode</div>
			<Switch on:change={handleDcModeToggle} checked={isDcChargerData} onColor="#215ef4"/>
		</div>
		<div class="ev-connect-switch">
			<div>Reject Start TXN</div>
			<Switch on:change={handleRejectTxnEnabledToggle} checked={rejectTxnEnabledData} onColor="#215ef4"/>
		</div>
	
		<div class="payload-list-wrapper">
			<div class="payload-item">
				<div class="payload-item-title">StartTransaction</div>
				<div class="payload-item-actions">
					<button on:click={sendStartTxRequest} disabled={!isWsConencted} class="btn-icon-md btn-outline-primary"><MdSend /></button>
					<button on:click={() => setSendInputValue(getStartTxPayload())} disabled={!isWsConencted} class="btn-icon-md btn-outline-secondary"><MdEdit /></button>
				</div>
			</div>
			<div class="payload-item">
				<div class="payload-item-title">MeterValues</div>
				<div class="payload-item-actions">
					<button on:click={sendMeterValuesRequest} disabled={!isWsConencted} class="btn-icon-md btn-outline-primary"><MdSend /></button>
					<button on:click={() => setSendInputValue(getMeterValuesPayload(null, isDcChargerData))} disabled={!isWsConencted} class="btn-icon-md btn-outline-secondary"><MdEdit /></button>
				</div>
			</div>
			<div class="payload-item">
				<div class="payload-item-title">StopTransaction</div>
				<div class="payload-item-actions">
					<button on:click={sendStopTxRequest} disabled={!isWsConencted} class="btn-icon-md btn-outline-primary"><MdSend /></button>
					<button on:click={() => setSendInputValue(getStopTxPayload())} disabled={!isWsConencted} class="btn-icon-md btn-outline-secondary"><MdEdit /></button>
				</div>
			</div>
			<div class="payload-item">
				<div class="payload-item-title">StatusNotification</div>
				<div class="payload-item-actions">
					<button on:click={sendStatusNotifRequest} disabled={!isWsConencted} class="btn-icon-md btn-outline-primary"><MdSend /></button>
					<button on:click={() => setSendInputValue(getStatusNotifPayload())} disabled={!isWsConencted} class="btn-icon-md btn-outline-secondary"><MdEdit /></button>
				</div>
			</div>
			<div class="payload-item">
				<div class="payload-item-title">Authorize</div>
				<div class="payload-item-actions">
					<button on:click={sendAuthRequest} disabled={!isWsConencted} class="btn-icon-md btn-outline-primary"><MdSend /></button>
					<button on:click={() => setSendInputValue(getAuthPayload())} disabled={!isWsConencted} class="btn-icon-md btn-outline-secondary"><MdEdit /></button>
				</div>
			</div>
			<div class="payload-item">
				<div class="payload-item-title">BootNotification</div>
				<div class="payload-item-actions">
					<button on:click={sendBootRequest} disabled={!isWsConencted} class="btn-icon-md btn-outline-primary"><MdSend /></button>
					<button on:click={() => setSendInputValue(getBootPayload())} disabled={!isWsConencted} class="btn-icon-md btn-outline-secondary"><MdEdit /></button>
				</div>
			</div>
			<div class="payload-item">
				<div class="payload-item-title">HeartBeat</div>
				<div class="payload-item-actions">
					<button on:click={sendHeartbeatRequest} disabled={!isWsConencted} class="btn-icon-md btn-outline-primary"><MdSend /></button>
					<button on:click={() => setSendInputValue(getHeartbeatPayload())} disabled={!isWsConencted} class="btn-icon-md btn-outline-secondary"><MdEdit /></button>
				</div>
			</div>
			
			
		</div>
		<div class="custom-payload-input">
			<textarea class="send-input" bind:value={sendInputValue} readonly={!isWsConencted}></textarea>
			<button on:click={sendMessage} class="btn-outline-primary" disabled={!isWsConencted || !sendInputValue}>Send</button>
		</div>
	</sidebar>

	</main>

<style>



	:global(button){
		margin-bottom: 0;
		cursor: pointer;
	}
	:global(body) {
		margin: 0;
		padding: 50px 0 0;
	}
	:global(.btn-outline-primary) {
		background: #fff;
		border-radius: 5px;
		border-color: #b5c3e8;
		color: #215ef4;
		transition: all 0.2s;
	}
	:global(.btn-outline-primary:hover) {
		background-color: #f0f3f9;
	}

	:global(.btn-outline-primary:disabled) {
		opacity: 0.5;
		cursor: initial;
		background: #fff !important;
	}

	:global(.btn-outline-secondary) {
		background: #fff;
		border-radius: 5px;
		border-color: #b5c3e8;
		color: #657497;
		transition: all 0.2s;
	}
	:global(.btn-outline-secondary:hover) {
		background-color: #f0f3f9;
	}

	:global(.btn-outline-secondary:disabled) {
		opacity: 0.5;
		cursor: initial;
		background: #fff !important;
	}

	:global(.btn-primary) {
		background: #215ef4;
		border-radius: 5px;
		border: none;
		color: #fff;
		transition: all 0.2s;
	}
	:global(.btn-primary:hover) {
		background-color: #1751e1;
	}

	:global(.btn-primary:disabled) {
		opacity: 0.5;
		cursor: initial;
		background: #1751e1 !important;
	}

	header{
		position: fixed;
		top: 0;
		left: 0;
		width: 100%;
		padding:5px 15px;
		height: 50px;
		box-sizing: border-box;
		display: flex;
		align-items: center;
		background-color: #0c1031;
		z-index: 1000;
	}

	header .icon{
		color: #fff;
	}

	.dashboard-welcome-screen{
		display: flex;
		align-items: center;
		width: 100%;
		flex-direction: column;
		justify-content: center;
	}

	hr{
		height: 1px;
		background: #dbe1f0;
		border: none;
	}

	*{
		box-sizing: border-box;
	}
	main {
		text-align: center;
		max-width: 240px;
		margin: 0 auto;
	}

	section{
		padding: 15px;
		width: calc(100% - 350px);
		min-height: calc(100vh - 50px);
		position: relative;
		display: flex;
		flex-direction: column;
	}


	sidebar{
		display: flex;
		flex-direction: column;
		position: fixed;
		top: 50px;
		right: 0;
		background: #fff;
		padding: 20px;
		height: calc(100vh - 50px);
		border-left: 1px solid #dbe1f0;
		z-index: 999;
		width: 350px;
	}

	.header-left{
		flex-basis: 60%;
	}

	.header-left .ws-link-bar{
		display: flex;
		align-items: center;
	}
	.header-right{
		flex: 1;
		display: flex;
		justify-content: right;
	}


	.ws-link-bar input, .ws-link-bar-btn{
		margin-bottom: 0;
	}

	.ws-link-bar input{
		flex: 1;
		border-radius: 5px;
		height: 30px;
		margin-right: 5px;
		background: #1b204f;
		border-color: #ffffff2b;
		color: #fff;
		transition: all 0.2s;
	}

	.ws-link-bar input:hover{
		background-color: #1f255b;
	}
	.ws-link-bar input:active, .ws-link-bar input:focus{
		background-color: #252c6a;
	}

	

	  .icon {
			color: #215ef4;
			width: 22px;
			height: 22px;
		}
	.content-wrapper{
		display: flex;
		flex: 1;

	}

	:global(.no-btn-style){
		background: none;
		padding: 0;
		border: none;
	}

	:global(.btn-icon-md){
		margin-bottom: 0;
		width: 28px;
		height: 28px;
		display: flex;
		justify-content: center;
		align-content: center;
	}



	.payload-item-actions{
		display: flex;
	}
	.payload-item-actions button{
		margin-left: 5px;
	}


	.payload-item{
		display: flex;
		justify-content: space-between;
		margin-bottom: 10px;
		background-color: #eff2fb;
		padding: 3px 5px 3px 10px;
		border-radius: 5px;
		align-items: center;
		font-size: 14px;
	}

	.payload-item-title{
		font-weight: 500;
	}

	.payload-list-wrapper{
		max-height: 54%;
		overflow: scroll;
	}

	.custom-payload-input{
		display: flex;
		flex-direction: column;
		flex: 1;
		padding: 20px 0 0;
	}

	.send-input{
		flex: 1;
		border-radius: 5px;
	}

	.ev-connect-switch{
		display: flex; 
		justify-content: space-between;
		align-items: center;
		 margin-bottom: 20px
	}



	@media (min-width: 640px) {
		main {
			max-width: none;
		}
	}
</style>