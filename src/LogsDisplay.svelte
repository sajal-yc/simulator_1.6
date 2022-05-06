<script>
    import MdAddBox from 'svelte-icons/md/MdAddBox.svelte'
	import MdIndeterminateCheckBox from 'svelte-icons/md/MdIndeterminateCheckBox.svelte'
	import MdCheck from 'svelte-icons/md/MdCheck.svelte'
	import MdErrorOutline from 'svelte-icons/md/MdErrorOutline.svelte'
	import MdArrowUpward from 'svelte-icons/md/MdArrowUpward.svelte'
	import MdArrowDownward from 'svelte-icons/md/MdArrowDownward.svelte'

    import CopyToClipboard from './CopyToClipboard.svelte'
	
	export let logs = [];

	const toggleLogMsgFormatting = (id) => {
		const logIndex = logs.findIndex(log => log.id === id)
		logs[logIndex].isFormated = !logs[logIndex].isFormated;
	}

	const renderOcppEventName = (msg) => {
		try {
			if(JSON.parse(msg)[0] === 2){
				return JSON.parse(msg)[2];
			} 
			return '';
		} catch (e) {
			return '';
		}
	}

	const validateJson = (json) => {
		try{
			return !!JSON.parse(json);
		}
		catch (error){
			return false
		}
	}

</script>

<div class="log-wrapper">
    {#each logs as { type, from, timestamp, message, id, isFormated, replyId, errorMsg } (id)}
        <div 
            class={from === "server" ? "log-entry log-entry-cs" : "log-entry"}
        >
            <div class="log-header">
                <div class="log-header-left">
                    <code class="log-header-code">
						{#if from === "server"}
							<span class="icon msg-icon"><MdArrowDownward /></span>
						{/if}
						{#if from === "charger"}
							<span class="icon msg-icon"><MdArrowUpward/></span>
						{/if}
						<strong>{from}</strong>: {timestamp}
					</code> 

                    {#if renderOcppEventName(message)}
                        <span class="label">
                            {renderOcppEventName(message)}
                        </span>
                    {/if}
                </div>
                <div class="log-action-items">
					{#if errorMsg}
                       <div class="icon error-icon" title={`"${errorMsg}", more details can be found in console.`} ><MdErrorOutline /></div>
                    {/if}
                    {#if replyId}
                       <div class="icon check-icon" title="Received reply from CS"><MdCheck/></div>
                    {/if}
					{#if (from === "charger" || from === "server") }
                        {#if validateJson(message)}
                           <CopyToClipboard title="Copy Message Id" copyValue={JSON.parse(message)[1]} />
                        {/if}
                    {/if}
					{#if from === "server" || from === "charger"}
						<button on:click={() => toggleLogMsgFormatting(id)} class="icon no-btn-style">
							{#if isFormated}
								<MdIndeterminateCheckBox/>
							{:else}
								<MdAddBox  />
							{/if}
						</button>
					{/if}
                </div>
            </div>	
            <div class={type === "error" ? "error-log" : ""}>
                {#if isFormated}
                    <pre><code>{message}</code></pre>
                {:else}
                    <code>{message}</code>
                {/if}
            </div>	
            <hr />
        </div>
    {/each}
</div>

<style>
    .icon {
        color: #215ef4;
        width: 22px;
        height: 22px;
	}
	.log-wrapper{
		text-align: left;
		flex: 2;
	}
	.log-entry{
		background-color: #fff;
		padding: 0 2px;
	}
	.log-entry-cs{
		background-color: #d9ffea;
	}
	.log-header{
		display: flex;
		justify-content: space-between;
	}
	.log-action-items{
		display: flex;
	}
	.log-action-items button{
		margin-left: 5px;
	}
	.log-wrapper code {
		word-break: break-word;
	}
	.log-wrapper div:nth{
		text-align: left;
	}
	

	.error-log{
		color: red;
	}

	.error-icon{
		color: red; 
		margin-right: 6px;
		width: 18px;
		height: 18px;
	}

	.check-icon{
		color: #b3b3b3; 
		margin-right: 6px;
	}
	.msg-icon{
		margin-right: 4px;
		color: orange;
		display: inline-block;
		width: 18px;
		height: 18px;
	}

	.log-header-code{
		display: flex;
		align-items: center;
	}

	.label{
		background: #005c80;
		font-size: 12px;
		padding: 1px 4px;
		border-radius: 2px;
		color: #fff;
		margin-left: 4px;
	}

	.log-header-left{
		display: flex;
		justify-content: center;
		align-items: center;
	}
</style>