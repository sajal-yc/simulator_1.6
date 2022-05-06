<script>
	import { createEventDispatcher, onDestroy } from 'svelte';
	import MdClose from 'svelte-icons/md/MdClose.svelte'

	const dispatch = createEventDispatcher();
	const close = () => dispatch('close');

	let modal;

	const handle_keydown = e => {
		if (e.key === 'Escape') {
			close();
			return;
		}

		if (e.key === 'Tab') {
			// trap focus
			const nodes = modal.querySelectorAll('*');
			const tabbable = Array.from(nodes).filter(n => n.tabIndex >= 0);

			let index = tabbable.indexOf(document.activeElement);
			if (index === -1 && e.shiftKey) index = 0;

			index += tabbable.length + (e.shiftKey ? -1 : 1);
			index %= tabbable.length;

			tabbable[index].focus();
			e.preventDefault();
		}
	};

	const previously_focused = typeof document !== 'undefined' && document.activeElement;

	if (previously_focused) {
		onDestroy(() => {
			previously_focused.focus();
		});
	}
</script>

<svelte:window on:keydown={handle_keydown}/>

<div class="modal-background" on:click={close}></div>

<div class="modal" role="dialog" aria-modal="true" bind:this={modal}>
	<div class="modal-wrapper">
		<slot name="header"></slot>
		<slot></slot>
		<!-- svelte-ignore a11y-autofocus -->
		<button autofocus on:click={close}><MdClose /></button>
	</div>
</div>

<style>
	button{
		position:absolute;
		top: 10px;
		right: 10px;
		background-color: #eff2fb;
		border: none;
		cursor: pointer;
		width: 30px;
		height: 30px;
		display: flex;
		justify-content: center;
		align-items: center;
		border-radius: 5px;
	}
	button:hover{
		background-color: #dee3f2;
	}

	svg{
		color: #657497;
	}
	.modal-wrapper{
		position: relative;
		padding: 1em;
	}
	.modal-background {
		position: fixed;
		top: 0;
		left: 0;
		width: 100%;
		height: 100%;
		background: rgba(0,0,0,0.3);
        z-index: 9999;
	}

	.modal {
		position: absolute;
		left: 50%;
		top: 50%;
		width: calc(100vw - 4em);
		max-width: 32em;
		max-height: calc(100vh - 1em);
		overflow: auto;
		transform: translate(-50%,-50%);
		border-radius: 5px;
		background: white;
        z-index: 10000;
	}

	button {
		display: block;
	}
</style>