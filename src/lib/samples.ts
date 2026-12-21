export interface SampleSnippet {
  id: string
  label: string
  filename: string
  source: string
}

export const SAMPLES: SampleSnippet[] = [
  {
    id: 'mysql',
    label: 'MySQL TIMESTAMP schema',
    filename: 'sessions.sql',
    source: `-- Session store still using 32-bit time types
CREATE TABLE sessions (
  id BIGINT PRIMARY KEY,
  user_id INT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at INT NOT NULL,
  updated_at DATETIME NOT NULL
);
`,
  },
  {
    id: 'c-time',
    label: 'C time_t / int32 cast',
    filename: 'clock.c',
    source: `#include <stdint.h>
#include <time.h>

int32_t issued_at(void) {
    time_t now = time(NULL);
    int32_t stamp = (int32_t)time(NULL);
    int legacy = (int)time(NULL);
    return stamp + (int32_t)now + legacy * 0;
}
`,
  },
  {
    id: 'proto',
    label: 'Protobuf int32 epoch',
    filename: 'event.proto',
    source: `syntax = "proto3";

message DeviceEvent {
  string device_id = 1;
  int32 epoch_seconds = 2;
  int64 payload_id = 3;
  int32 expires_at = 4;
}
`,
  },
  {
    id: 'js',
    label: 'JS 32-bit epoch math',
    filename: 'epoch.js',
    source: `export function packExpiry(date) {
  const seconds = Math.floor(date.getTime() / 1000);
  const truncated = seconds | 0;
  const unsigned = Date.now() >>> 0;
  return { truncated, unsigned };
}
`,
  },
  {
    id: 'python',
    label: 'Python struct 32-bit pack',
    filename: 'wire.py',
    source: `import struct
import time

def encode_heartbeat():
    now = int(time.time())
    return struct.pack("<i", now)
`,
  },
  {
    id: 'go',
    label: 'Go int32 Unix cast',
    filename: 'stamp.go',
    source: `package stamp

import "time"

func Issued() int32 {
    return int32(time.Now().Unix())
}
`,
  },
  {
    id: 'java',
    label: 'Java int epoch cast',
    filename: 'TokenClock.java',
    source: `import java.time.Instant;

public final class TokenClock {
  public int expiresAt(Instant instant) {
    return (int) instant.getEpochSecond();
  }
}
`,
  },
]
