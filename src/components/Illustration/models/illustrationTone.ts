import {SemanticType} from '@/utils/SemanticType'

export const illustrationToneMap: Record<SemanticType, string> = {
  [SemanticType.PRIMARY]: 'tone-primary',
  [SemanticType.SECONDARY]: 'tone-description',
  [SemanticType.NEGATIVE]: 'tone-negative',
  [SemanticType.POSITIVE]: 'tone-positive',
  [SemanticType.WARNING]: 'tone-warning',
  [SemanticType.INFO]: 'tone-info',
}
