const renderer = require('react-test-renderer');
const { act } = renderer;

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

const App = require('../App').default;

describe('App', () => {
  it('renders the modernized app shell', async () => {
    let tree;

    await act(async () => {
      tree = renderer.create(<App />);
    });

    expect(tree.toJSON()).toBeTruthy();
  });
});
