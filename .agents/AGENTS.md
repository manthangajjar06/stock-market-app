# Workspace Customization Rules

## Expo & React Native Best Practices

### 1. Dynamic Host IP Auto-Detection for Physical Devices
When connecting an Expo Go React Native app to a local Express/Node.js backend, do not rely solely on `10.0.2.2` or `localhost`. Extract the host IP dynamically from `expo-constants`:
```typescript
import Constants from 'expo-constants';

const extractIp = (str: any): string | null => {
    if (!str || typeof str !== 'string') return null;
    const match = str.match(/\b(?:\d{1,3}\.){3}\d{1,3}\b/);
    return match ? match[0] : null;
};

const getDefaultApiUrl = (): string => {
    try {
        const c = Constants as any;
        const candidates = [
            c.expoConfig?.hostUri,
            c.linkingUri,
            c.experienceUrl,
            c.manifest2?.extra?.expoGo?.developer?.tool,
            c.manifest?.debuggerHost,
            c.manifest?.hostUri
        ];

        for (const candidate of candidates) {
            const ip = extractIp(candidate);
            if (ip) {
                return `http://${ip}:3000`;
            }
        }
    } catch (e) {
        console.error('Error auto-detecting host IP:', e);
    }

    return Platform.OS === 'android' ? 'http://10.0.2.2:3000' : 'http://localhost:3000';
};
```

### 2. Stream-Triggered Backend Scraper Execution
When working with asynchronous backend jobs that return a `jobId`, remember that job registration (`POST /api/scrape`) only prepares the job metadata. The client must invoke the corresponding streaming endpoint (`GET /api/stream/:jobId`) to trigger actual server execution.

### 3. Mandatory Text Wrapper Invariant
In React Native components and JSX helper functions, ALL text string primitives (including fallback strings like `'Loading...'` or `'N/A'`) MUST be wrapped in a `<Text>` component to prevent `Text strings must be rendered within a <Text> component` errors.
