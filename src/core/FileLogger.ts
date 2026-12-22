import { Logger, LogLevel } from '@littlemissrobot/highfive';

import type { LocalFilesystem } from '@/core/LocalFilesystem';

export default class FileLogger implements Logger {

    private writeQueue: Promise<void> = Promise.resolve();

    constructor(private readonly filesystem: Pick<LocalFilesystem, 'append'>) {}

    private appendLine(message: string): void {
        this.writeQueue = this.writeQueue
            .then(() => this.filesystem.append('log.txt', `\n${message}`))
            .catch((error) => {
                console.error('Failed to write log:', error);
            });
    }

    public error(message: string): void {
        this.appendLine(`[ERROR] ${message}`);
    }

    public info(message: string): void {
        this.appendLine(`[INFO] ${message}`);
    }

    public warning(message: string): void {
        this.appendLine(`[WARN] ${message}`);
    }

    public log(level: LogLevel, message: string): void {
        if (level === LogLevel.INFO) {
            this.info(message);
        }
        if (level === LogLevel.ERROR) {
            this.error(message);
        }
        if (level === LogLevel.WARNING) {
            this.warning(message);
        }
    }
}