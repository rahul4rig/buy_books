const formatMeta = (meta) => {
  if (!meta || Object.keys(meta).length === 0) return '';
  return ` ${JSON.stringify(meta)}`;
};

const formatLine = (level, message, meta) => {
  const time = new Date().toLocaleTimeString('en-IN', { hour12: false });
  return `[${time}] ${level.toUpperCase()}: ${message}${formatMeta(meta)}`;
};

export const logger = {
  info(message, meta) {
    if (process.env.NODE_ENV !== 'test') {
      console.log(formatLine('info', message, meta));
    }
  },
  warn(message, meta) {
    if (process.env.NODE_ENV !== 'test') {
      console.warn(formatLine('warn', message, meta));
    }
  },
  error(message, meta) {
    console.error(formatLine('error', message, meta));
  },
};
