import {SemanticType, createSemanticTypeMap} from '@/utils/SemanticType'

export const infoCardSemanticTypeMap = createSemanticTypeMap({
  [SemanticType.PRIMARY]: 'tone-primary surface-soft',
  [SemanticType.SECONDARY]: 'bg-surface-muted',
  [SemanticType.POSITIVE]: 'tone-positive surface-soft',
  [SemanticType.NEGATIVE]: 'tone-negative surface-soft',
  [SemanticType.WARNING]: 'tone-warning surface-soft',
  [SemanticType.INFO]: 'tone-info surface-soft',
}, type => `tone-${ type } surface-soft`)

export const infoCardIconSemanticTypeMap = createSemanticTypeMap({
  [SemanticType.PRIMARY]: 'tone-primary text-tone',
  [SemanticType.SECONDARY]: 'text-description',
  [SemanticType.POSITIVE]: 'tone-positive text-tone',
  [SemanticType.NEGATIVE]: 'tone-negative text-tone',
  [SemanticType.WARNING]: 'tone-warning text-tone',
  [SemanticType.INFO]: 'tone-info text-tone',
}, type => `tone-${ type } text-tone`)
