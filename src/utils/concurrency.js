// ============================================================
// Promise concurrency limiter (no external dependency).
// Limits the number of async operations running in parallel.
// ============================================================

function pLimit(concurrency) {
    const queue = [];
    let activeCount = 0;

    const next = () => {
        activeCount--;
        if (queue.length > 0) {
            queue.shift()();
        }
    };

    return (fn) => new Promise((resolve, reject) => {
        const run = async () => {
            activeCount++;
            try {
                resolve(await fn());
            } catch (err) {
                reject(err);
            } finally {
                next();
            }
        };

        if (activeCount < concurrency) {
            run();
        } else {
            queue.push(run);
        }
    });
}

module.exports = { pLimit };
