'use strict';
const expect = require('chai').expect;
const File = require('vinyl');
const removeExpressions = require('../lib/gulp-polymer-rename-remove');
const InspectStream = require('./utility/inspect-stream');

describe('gulp-polymer-rename - remove phase', function() {
  it('should handle a file with an empty source map', function() {
    return new Promise((resolve, reject) => {
      const fakeFile = new File({
        contents: Buffer.from('var a = 1;\n'),
        path: './foo-bar.js'
      });
      fakeFile.sourceMap = {version: 3, file: 'foo-bar.js', names: [], mappings: '', sources: []};

      const remover = removeExpressions();
      remover.pipe(new InspectStream(resolve));
      remover.on('error', reject);
      remover.end(fakeFile);
    }).then(file => {
      expect(file.contents.toString('utf8')).to.contain('var a = 1;');
    });
  });
});
