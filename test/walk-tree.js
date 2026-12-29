'use strict';
const expect = require('chai').expect;
const parse5 = require('parse5');
const PolymerTemplateExpressions =
    require('../lib/extract-expressions/polymer-template-expressions');

/**
 * Runs the walker over real parse5 output. The constructor needs a full
 * polymer-analyzer document, so build a bare instance instead and record
 * the visits.
 *
 * @param {string} html
 * @return {!Array<string>} "+tag" for each pre-visit, "-tag" for each post-visit
 */
function walk(html) {
  const visits = [];
  const label = node => node.tagName || node.nodeName;
  const walker = Object.create(PolymerTemplateExpressions.prototype);
  walker.visitNodePre = node => {
    visits.push('+' + label(node));
  };
  walker.visitNodePost = node => {
    visits.push('-' + label(node));
  };
  walker.walkTree(parse5.parseFragment(html));
  return visits;
}

describe('PolymerTemplateExpressions walkTree', () => {
  it('visits each node before its children and again after them', () => {
    expect(walk('<div><p></p><span></span></div>')).to.deep.equal([
      '+#document-fragment',
      '+div', '+p', '-p', '+span', '-span', '-div',
      '-#document-fragment'
    ]);
  });

  it('visits the post-callback for leaf nodes', () => {
    expect(walk('<br>')).to.deep.equal([
      '+#document-fragment', '+br', '-br', '-#document-fragment'
    ]);
  });

  it('walks into <template> content, which parse5 stores outside childNodes', () => {
    expect(walk('<template is="dom-repeat"><b></b></template>')).to.deep.equal([
      '+#document-fragment',
      '+template', '+b', '-b', '-template',
      '-#document-fragment'
    ]);
  });

  it('keeps nested dom-repeat enter/exit properly paired', () => {
    // visitNodePost pops the scope stack, so nesting must unwind in order
    expect(walk(
        '<template is="dom-repeat"><template is="dom-repeat"><i></i></template><u></u></template>'
    )).to.deep.equal([
      '+#document-fragment',
      '+template',
      '+template', '+i', '-i', '-template',
      '+u', '-u',
      '-template',
      '-#document-fragment'
    ]);
  });

  it('visits <script> and <style> but not their contents', () => {
    const visits = walk('<style>.a{}</style><script>var x = 1;</script><p>hi</p>');
    expect(visits).to.not.include('+#text.a{}');
    expect(visits).to.deep.equal([
      '+#document-fragment',
      '+style', '-style',
      '+script', '-script',
      '+p', '+#text', '-#text', '-p',
      '-#document-fragment'
    ]);
  });

  it('visits every node exactly once, with balanced pre/post', () => {
    const visits = walk(
        '<div a="[[x]]">text {{y}}<ul><li>1</li><li>2</li></ul><!-- c --></div>');
    const stack = [];
    visits.forEach(visit => {
      const name = visit.slice(1);
      if (visit[0] === '+') {
        stack.push(name);
      } else {
        expect(stack.pop()).to.equal(name);
      }
    });
    expect(stack).to.be.empty;
    expect(visits.filter(v => v[0] === '+')).to.have.length(
        visits.filter(v => v[0] === '-').length);
  });
});
