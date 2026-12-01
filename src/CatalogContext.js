import React from 'react';

export const CatalogContext = React.createContext({ categories: [], inclusionItems: [] });

export const useCatalog = () => React.useContext(CatalogContext);