<script>
	import { chargerState, connectorsState } from './store.js';
    let chargerStateData, connectorsStateData;

	const unsubscribeChargerState = chargerState.subscribe(value => {
		chargerStateData = value;
	});

	const unsubscribeConnectorsState = connectorsState.subscribe(value => {
		connectorsStateData = value;
	});

</script>

<div class="indicators-wrapper">
    <div class="indicator-item">
        {#if chargerStateData.status === "Available"}
            <div class={`bulb-green bulb`} title={chargerStateData.status}></div>
        {:else if chargerStateData.status === "Unavailable"}
            <div class={`bulb`} title={chargerStateData.status}></div>
        {:else}
            <div class={`bulb-red bulb`} title={chargerStateData.status}></div>        
        {/if}
       
        <div>Charger</div>
    </div>
    {#each connectorsStateData as connector}
        <div class="indicator-item">
            {#if connector.status === "Available"}
                <div class={`bulb-green  bulb`} title={connector.status}></div>
            {:else if connector.status === "Preparing"}
                <div class={`bulb-yellow  bulb`} title={connector.status}></div>
            {:else if connector.status === "SuspendedEv" || connector.status === "SuspendedEVSE"}
                <div class={`bulb-orange  bulb`} title={connector.status}></div>
            {:else if connector.status === "Charging"}
                <div class={`bulb-blue  bulb`} title={connector.status}></div>    
            {:else if connector.status === "Finishing"}
                <div class={`bulb-purple  bulb`} title={connector.status}></div> 
            {:else if connector.status === "Unavailable"}
                <div class={`bulb`} title={connector.status}></div> 
            {:else}
                <div class={`bulb-red  bulb`} title={connector.status}></div>       
            {/if}
            <div>Connector {connector.id}</div>
        </div>
    {/each}
</div>



<style>
    .indicators-wrapper{
        display: flex;
        flex-direction: row;
        align-items: center;
        margin-right: 15px;
    }
    .indicator-item{
        display: flex;
        flex-direction: row;
        align-items: center;
        margin-left: 10px;
        color: #9f9595;
        font-size: 12px;
    }
    .bulb {
        width: 12px;
        height: 12px;
        background: #fff;
        border-radius: 50%;
        margin-right: 10px;
    }

    .bulb-yellow {
        background: #ffff00;
        box-shadow: 0 0 10px #ffff00;
    }

    .bulb-green {
        background: #76ff03;
        box-shadow: 0 0 10px #76ff03;
    }

    .bulb-blue {
        background: #4fc3f7;
        box-shadow: 0 0 10px #4fc3f7;
        animation: blinkBlue 1s infinite;
    }

    .bulb-orange {
        background: #f57c00;
        box-shadow: 0 0 10px #f57c00;
    }

    .bulb-purple{
        background: #f06292;
        box-shadow: 0 0 50px #f06292;
    }

    .bulb-red{
        background: #f06262;
        box-shadow: 0 0 50px #f06262;
    }


    @keyframes blinkBlue {
        from { background-color: rgb(0, 157, 255); }
        50% { background-color: rgb(83, 142, 255); box-shadow: rgba(0, 0, 0, 0.2) 0 -1px 7px 1px, inset #125364 0 -1px 9px, rgba(6, 138, 255, 0.5) 0 2px 0}
        to { background-color: rgb(108, 166, 255); }
    }

    @keyframes ani {
    0%, 40%, 100%
    {
        transform: scale(0.8);
    }
    20%
    {
        transform: scale(1);
    }
    }
</style>