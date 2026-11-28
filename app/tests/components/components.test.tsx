import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactElement } from 'react';

import { Button, EmptyState, UpcomingCard } from '@/components';
import { ThemeProvider } from '@/theme';

const renderWithTheme = (ui: ReactElement) =>
  render(<ThemeProvider preference="light">{ui}</ThemeProvider>);

describe('componentes base', () => {
  it('Button expõe papel de botão e dispara onPress', async () => {
    const onPress = jest.fn();
    await renderWithTheme(<Button label="Concluir devocional" onPress={onPress} />);
    fireEvent.press(screen.getByRole('button', { name: 'Concluir devocional' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('Button desabilitado não dispara onPress', async () => {
    const onPress = jest.fn();
    await renderWithTheme(<Button label="Salvar" onPress={onPress} disabled />);
    fireEvent.press(screen.getByRole('button', { name: 'Salvar' }));
    expect(onPress).not.toHaveBeenCalled();
  });

  it('EmptyState mostra título como cabeçalho', async () => {
    await renderWithTheme(
      <EmptyState title="Seu diário está em branco" description="Um lugar para guardar." />,
    );
    expect(screen.getByRole('header', { name: 'Seu diário está em branco' })).toBeTruthy();
  });

  it('UpcomingCard informa a etapa', async () => {
    await renderWithTheme(<UpcomingCard stage="Etapa 2" title="Leitura" description="Em breve." />);
    expect(screen.getByText('Etapa 2')).toBeTruthy();
  });
});
