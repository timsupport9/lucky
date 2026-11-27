'use strict';

class SearchIndex {
  constructor() {
    this.documents = [];
  }

  indexDocuments(type, items = []) {
    const cleanType = String(type || 'item').toLowerCase();
    this.documents = this.documents.filter((d) => d.type !== cleanType);
    for (const item of items) {
      const title = String(item.title || item.name || '');
      const subtitle = String(item.category || item.role || item.subtitle || '');
      const haystack = `${title} ${subtitle} ${String(item.description || '')}`.toLowerCase();
      this.documents.push({
        id: item.id,
        type: cleanType,
        title,
        subtitle,
        haystack,
        raw: item
      });
    }
    return this.documents.filter((d) => d.type === cleanType).length;
  }

  search({ q = '', type = 'all', limit = 20, offset = 0 } = {}) {
    const query = String(q || '').trim().toLowerCase();
    const filterType = String(type || 'all').trim().toLowerCase();

    const matched = this.documents.filter((doc) => {
      if (filterType !== 'all' && doc.type !== filterType) return false;
      if (!query) return true;
      return doc.haystack.includes(query);
    });

    const total = matched.length;
    const items = matched.slice(offset, offset + limit).map((d) => ({
      id: d.id,
      type: d.type,
      title: d.title,
      subtitle: d.subtitle
    }));

    return { total, items };
  }
}

module.exports = { SearchIndex, searchIndex: new SearchIndex() };
