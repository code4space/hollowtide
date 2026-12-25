const DEFAULT = 54429;
export const localPortOf = ({ LOCAL_DB_PORT }: NodeJS.ProcessEnv) => Number(LOCAL_DB_PORT || DEFAULT);
