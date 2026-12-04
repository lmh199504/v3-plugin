export interface VirtualDesktop {
	id: string;
	name: string;
}

export interface IDesktopData {
	desktops: VirtualDesktop[];
	currentId: string;
}

export const createDesktop = (name?: string): VirtualDesktop => {
	return {
		id: Date.now() + '',
		name: name || '桌面',
	};
};
