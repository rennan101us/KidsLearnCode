/**
 * Alias de compatibilidade legado -> FirebaseClient
 * Todas as operações de Auth e Banco de Dados agora rodam 100% no Google Firebase.
 */
import { FirebaseClient } from './FirebaseClient.js';

export { FirebaseClient as SupabaseClient, FirebaseClient };
export default FirebaseClient;
