<script>
import { add_styles } from 'svelte/internal';

    import Modal from './Modal.svelte';
	import { cpSettingsModalVisible, cpConfigs, connectorsState } from './store.js';
    
    let isModalVisible;
    let cpConfigsData;

    const unsubscribe = cpSettingsModalVisible.subscribe(value => {
		isModalVisible = value;
	});
    const unsubscribeCpConfigs = cpConfigs.subscribe(value => {
		cpConfigsData = value;
	});

    const hideModal = () => {
		cpSettingsModalVisible.set(false);
	}

    const handleConnectorChange = (configs) => {
        const connectors = [];
        for(let i = 1; i <= configs.NumberOfConnectors; i++){
            connectors.push({
                id: i,
                status: "Available",
            });
        }
        connectorsState.set(connectors);
    }

    $: handleConnectorChange(cpConfigsData);

    const handleInputChange = () => {
        localStorage.setItem('cpConfigs', JSON.stringify(cpConfigsData));
    }
</script>

<div>
    {#if isModalVisible}
		<Modal on:close={hideModal}>
			<h2 slot="header">
				Configurations
			</h2>

            <form id="cpConfigForm">
                <!-- <label for="chargePointModel">Charge Point Modal</label>
                <input  type="text"  bind:value={$cpInfo.chargePointModel} name="chargePointModel" />

                <label for="chargePointVendor">Charge Point Vendor</label>
                <input  type="text"  bind:value={$cpInfo.chargePointVendor} name="chargePointVendor" />

                <label for="chargeBoxSerialNumber">Charge Point Serial Number</label>
                <input  type="text"  bind:value={$cpInfo.chargeBoxSerialNumber} name="chargeBoxSerialNumber" /> -->

                <h4>Charger Configurations</h4>

                <label for="NumberOfConnectors">Number of Connectors</label>
                <input min="1" max="4"  type="number" bind:value={$cpConfigs.NumberOfConnectors} on:input={handleInputChange} name="NumberOfConnectors" />

                <label for="HeartbeatInterval">HeartBeatInterval (Seconds)</label>
                <input min="1"  type="number" bind:value={$cpConfigs.HeartbeatInterval} on:input={handleInputChange} name="HeartbeatInterval" />

                <label for="MeterValueSampleInterval">MeterValueSampleInterval (Seconds)</label>
                <input min="1"  type="number" bind:value={$cpConfigs.MeterValueSampleInterval} on:input={handleInputChange} name="MeterValueSampleInterval" />

                <label for="ConnectionTimeOut">ConnectionTimeOut (Seconds)</label>
                <input min="1" max="4"  type="number" bind:value={$cpConfigs.ConnectionTimeOut} on:input={handleInputChange} name="ConnectionTimeOut" />

                <label for="Capacity">Charger Capacity (kWh)</label>
                <input min="1"  type="number" placeholder="Default value 30" bind:value={$cpConfigs.Capacity} on:input={handleInputChange} name="Capacity" />

                <label for="Voltage">Connector Voltage (V)</label>
                <input min="1"  type="number" placeholder="Default value 231" bind:value={$cpConfigs.Voltage} on:input={handleInputChange} name="Voltage" />

                <h4>EV Configurations</h4>
                <label for="EVLoad">Battery Capacity (kWh)</label>
                <input min="1"  type="number" placeholder="Default value 30" bind:value={$cpConfigs.EVLoad} on:input={handleInputChange} name="EVLoad" />

                <label for="InitialSoc">Initial SoC (%)</label>
                <input min="0" max="100"  type="number" placeholder="Default value 1" bind:value={$cpConfigs.InitialSoc} on:input={handleInputChange} name="InitialSoc" />


             </form>
		</Modal>
	{/if}
</div>


<style>
    input{
        border-radius: 5px;
        width: 100%;
    }
    form{
        text-align: left;
    }

    label{
        margin-bottom: 5px;
    }
</style>