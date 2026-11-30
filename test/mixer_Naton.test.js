const {
  hexToRgb
} = require('../public/javascripts/mixer');

describe('Paint Mixer', () => {
  describe('hexToRgb', () => {
    it('converts hex to RGB correctly', () => {
      expect(hexToRgb('#FF0000')).toEqual('rgb(255, 0, 0)');
    });
    it('Default To white if invalid hex', () => {
      expect(hexToRgb('asdad')).toEqual('rgb(255, 255, 255)');
    });
  });
});