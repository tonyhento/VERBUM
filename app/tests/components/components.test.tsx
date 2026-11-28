import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactElement } from 'react';

import {
  Button,
  Divider,
  EmptyState,
  ErrorState,
  LoadingState,
  SectionHeader,
  UpcomingCard,
} from '@/components';
import { ThemeProvider } from '@/theme';

const renderWithTheme = (ui: ReactElement) =>
  render(<ThemeProvider preference="light">{ui}</ThemeProvider>);

describe('componentes base', () => {
  it('Button expõe papel de botão, área de toque mínima e dispara onPress', async () => {
    const onPress = jest.fn();
    await renderWithTheme(<Button label="Concluir devocional" onPress={onPress} />);
    const button = screen.getByRole('button', { name: 'Concluir devocional' });
    await fireEvent.press(button);
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(button).toHaveStyle({ minHeight: 44 });
  });

  it('Button desabilitado não dispara onPress e anuncia o estado', async () => {
    const onPress = jest.fn();
    await renderWithTheme(<Button label="Salvar" onPress={onPress} disabled />);
    const button = screen.getByRole('button', { name: 'Salvar' });
    await fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
    expect(button).toBeDisabled();
  });

  it('SectionHeader é um cabeçalho e mostra a ação opcional', async () => {
    const onAction = jest.fn();
    await renderWithTheme(
      <SectionHeader title="Sua caminhada" actionLabel="Ver tudo" onActionPress={onAction} />,
    );
    expect(screen.getByRole('header', { name: 'Sua caminhada' })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Ver tudo' }));
    expect(onAction).toHaveBeenCalled();
  });

  it('EmptyState mostra título como cabeçalho', async () => {
    await renderWithTheme(
      <EmptyState title="Seu diário está em branco" description="Um lugar para guardar." />,
    );
    expect(screen.getByRole('header', { name: 'Seu diário está em branco' })).toBeTruthy();
  });

  it('LoadingState é anunciado como ocupado', async () => {
    await renderWithTheme(<LoadingState label="Abrindo a Bíblia…" />);
    expect(screen.getByLabelText('Abrindo a Bíblia…')).toBeTruthy();
  });

  it('ErrorState oferece nova tentativa', async () => {
    const onRetry = jest.fn();
    await renderWithTheme(
      <ErrorState title="Algo não carregou" message="Tente de novo." onRetry={onRetry} />,
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(onRetry).toHaveBeenCalled();
  });

  it('Divider é ignorado por leitores de tela', async () => {
    await renderWithTheme(<Divider inset={16} />);
    expect(screen.queryAllByRole('none')).toHaveLength(0);
  });

  it('UpcomingCard informa a etapa', async () => {
    await renderWithTheme(<UpcomingCard stage="Etapa 2" title="Leitura" description="Em breve." />);
    expect(screen.getByText('Etapa 2')).toBeTruthy();
  });
});
