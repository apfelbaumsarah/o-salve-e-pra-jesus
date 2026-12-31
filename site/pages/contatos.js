// O formulário e a ficha da equipe interpretam os contatos da mesma maneira.
(() => {
  function instagramLocal(valor) {
    const entrada = valor.trim();
    const link = entrada.match(/^(?:https?:\/\/)?(?:(?:www|m)\.)?instagram\.com\/@?([\w.]+)\/?(?:[?#]\S*)?$/i);
    const simples = entrada.match(/^\/?@?([\w.]+)\/?$/);
    const usuario = (link?.[1] || simples?.[1] || '').toLowerCase();
    if (!usuario || usuario.length > 30 || /^\.|\.$|\.\./.test(usuario)) return '';
    if (/^(?:(?:www|m)\.)?instagram\.com$/.test(usuario)) return '';
    if (/^(p|stories|reels?|explore|direct|accounts|share|tv)$/.test(usuario)) return '';
    return usuario;
  }

  function telefoneLocal(valor) {
    const numeros = valor.replace(/\D/g, '');
    if (valor.trim().startsWith('+')) return numeros.startsWith('55') ? numeros.slice(2) : '';
    // Se o DDD for 55, o número nacional já tem 10 ou 11 dígitos.
    return numeros.replace(/^55(?=\d{10,11}$)/, '');
  }

  function numeroValido(valor, soCelular = false) {
    if (!/^\+?[\d()\s.-]+$/.test(valor.trim())) return false;
    const numero = telefoneLocal(valor);
    return /^[1-9]\d9\d{8}$/.test(numero) || (!soCelular && /^[1-9]\d[2-5]\d{7}$/.test(numero));
  }

  function formatarTelefone(numero) {
    return numero.replace(/^(\d{2})(\d{4,5})(\d{4})$/, '($1) $2-$3');
  }

  function mascaraCelular(valor) {
    // Preserve o prefixo enquanto a pessoa digita. Nunca corte um número longo.
    if (!/^[\d()\s.-]+$/.test(valor)) return valor;
    const digitos = valor.replace(/\D/g, '');
    if (digitos.length > 11) return valor;
    if (digitos.length <= 2) return digitos;
    return '(' + digitos.slice(0, 2) + ') ' + digitos.slice(2, 7) + (digitos.length > 7 ? '-' + digitos.slice(7) : '');
  }

  globalThis.salveContatos = Object.freeze({
    instagramLocal, telefoneLocal, numeroValido, formatarTelefone, mascaraCelular,
  });
})();
