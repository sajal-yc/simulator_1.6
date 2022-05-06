<script>
    import MdContentCopy from 'svelte-icons/md/MdContentCopy.svelte'
    import MdCheck from 'svelte-icons/md/MdCheck.svelte'
    import { fade } from 'svelte/transition';

    export let copyValue;
    export let title;
    let input;
    let showCheck = false;


    const copyText = () => {
        input.select();
        input.setSelectionRange(0, 99999);
        navigator.clipboard.writeText(input.value);
        showCheck = true;

        setTimeout(() => {
            showCheck = false;
        }, 2000);
    }

</script>

<div style="position: relative;">
    <input bind:this={input} type="text" value={copyValue}>
    <button on:click={copyText} class="icon copy-icon no-btn-style">
        {#if showCheck}
            <span transition:fade><MdCheck /></span>
        {:else}
            <span title={title} transition:fade><MdContentCopy/></span>
        {/if}
    </button>
</div>

<style>
   
    span{
        position: absolute;
        top: 1px;
        left: 0;
    }
    input{
        width: 0;
        height: 0;
        visibility: hidden;
        margin: 0;
        padding: 0;
        position: absolute;
    }

    .icon {
			color: #215ef4;
			width: 22px;
			height: 22px;
	}

    .copy-icon {
        width: 19px;
        height: 19px;
        margin-top: 1px;
    }
</style>