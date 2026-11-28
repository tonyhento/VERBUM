import { configure } from '@testing-library/react-native';

// O banco bíblico real (7,6 MB) é copiado em cada teste de integração; sob
// carga (suítes em paralelo) a primeira tela pode levar mais de 1 s.
configure({ asyncUtilTimeout: 8000 });
