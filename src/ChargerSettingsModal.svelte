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
				Configure Charger
			</h2>

            <form id="cpConfigForm">
                <!-- <label for="chargePointModel">Charge Point Modal</label>
                <input  type="text"  bind:value={$cpInfo.chargePointModel} name="chargePointModel" />

                <label for="chargePointVendor">Charge Point Vendor</label>
                <input  type="text"  bind:value={$cpInfo.chargePointVendor} name="chargePointVendor" />

                <label for="chargeBoxSerialNumber">Charge Point Serial Number</label>
                <input  type="text"  bind:value={$cpInfo.chargeBoxSerialNumber} name="chargeBoxSerialNumber" /> -->

                <label for="NumberOfConnectors">Number of Connectors</label>
                <input min="1" max="4"  type="number" bind:value={$cpConfigs.NumberOfConnectors} on:input={handleInputChange} name="NumberOfConnectors" />

                <label for="HeartbeatInterval">HeartBeatInterval (Seconds)</label>
                <input min="1"  type="number" bind:value={$cpConfigs.HeartbeatInterval} on:input={handleInputChange} name="HeartbeatInterval" />

                <label for="MeterValueSampleInterval">MeterValueSampleInterval (Seconds)</label>
                <input min="1"  type="number" bind:value={$cpConfigs.MeterValueSampleInterval} on:input={handleInputChange} name="MeterValueSampleInterval" />

                <label for="ConnectionTimeOut">ConnectionTimeOut (Seconds)</label>
                <input min="1" max="4"  type="number" bind:value={$cpConfigs.ConnectionTimeOut} on:input={handleInputChange} name="ConnectionTimeOut" />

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