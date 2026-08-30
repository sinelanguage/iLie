import AsyncStorageMock from '@react-native-async-storage/async-storage/jest/async-storage-mock';
import renderer, { act } from 'react-test-renderer';

import App from '../App';

jest.mock('@react-native-async-storage/async-storage', () => AsyncStorageMock);

describe('App', () => {
  it('renders the modernized app shell', async () => {
    let tree: renderer.ReactTestRenderer | undefined;

    await act(async () => {
      tree = renderer.create(<App />);
    });

    expect(tree).toBeDefined();
    expect(tree!.toJSON()).toBeTruthy();
  });
});
