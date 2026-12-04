import type { IDesktopData, VirtualDesktop } from '@/newTab/model/desktop';
import { createDesktop } from '@/newTab/model/desktop';
import { defineStore } from 'pinia';

export const useDesktopStore = defineStore('virtualDesktop', {
	state: (): IDesktopData => ({
		desktops: [createDesktop('桌面 1')],
		currentId: '',
	}),
	getters: {
		current(state): VirtualDesktop | undefined {
			return (
				state.desktops.find(d => d.id === state.currentId) || state.desktops[0]
			);
		},
	},
	actions: {
		init() {
			if (!this.currentId && this.desktops.length) {
				this.currentId = this.desktops[0].id;
			}
		},
		addDesktop(name?: string) {
			const d = createDesktop(name);
			this.desktops.push(d);
			this.currentId = d.id;
			return d;
		},
		switchTo(id: string) {
			if (this.desktops.some(d => d.id === id)) {
				this.currentId = id;
			}
		},
		removeDesktop(id: string) {
			const idx = this.desktops.findIndex(d => d.id === id);
			if (idx === -1 || this.desktops.length <= 1) return;
			this.desktops.splice(idx, 1);
			if (this.currentId === id) {
				const next = this.desktops[Math.min(idx, this.desktops.length - 1)];
				this.currentId = next?.id ?? this.desktops[0].id;
			}
		},
	},
});
