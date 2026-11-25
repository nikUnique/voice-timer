// Application-level mutex serializing Vosk model initialization.
//
// react-native-vosk@2.1.7 creates a separate executor for every
// StorageService.unpack() invocation, and both language models share the
// same files/models/ directory, so concurrent loadModel() calls can
// interfere. This mutex guarantees only one model-loading operation runs
// at a time, including the asynchronous loadModel() Promise.
//
// Usage:
//   await voskModelMutex.runExclusive(async () => { ... });

class Mutex {
  constructor() {
    this.queue = Promise.resolve();
  }

  runExclusive(task) {
    // Chain onto the previous operation. If the previous operation failed,
    // still run the next one (do not propagate the rejection).
    const result = this.queue.then(
      () => task(),
      () => task(),
    );
    // Release the lock once the operation settles, success or failure.
    this.queue = result.then(
      () => undefined,
      () => undefined,
    );
    return result;
  }
}

export const voskModelMutex = new Mutex();
export default voskModelMutex;
