import { useSystemStore } from './system';
import { useUserStore } from './user';
import { useAppStore } from './app';
import { useInstallAppStore } from './installedApp';
import { useDesktopStore } from './desktop';
import { useFsStore } from './fs';

export {
	useSystemStore,
	useUserStore,
	useAppStore,
	useInstallAppStore,
	useDesktopStore,
	useFsStore,
};
export type { IFsNode } from './fs';
