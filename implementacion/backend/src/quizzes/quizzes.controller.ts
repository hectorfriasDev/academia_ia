import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { Quiz } from '../entities';
import { CreateQuizDto } from './dto/create-quiz.dto';
import { QueryQuizzesDto } from './dto/query-quizzes.dto';
import { QuizResult } from './dto/quiz-result.dto';
import { SubmitQuizDto } from './dto/submit-quiz.dto';
import { UpdateQuizDto } from './dto/update-quiz.dto';
import { QuizzesService } from './quizzes.service';

@Controller('quizzes')
export class QuizzesController {
  constructor(private readonly quizzesService: QuizzesService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() dto: CreateQuizDto): Promise<Quiz> {
    return this.quizzesService.create(dto);
  }

  @Get()
  findAll(@Query() query: QueryQuizzesDto): Promise<Quiz[]> {
    return this.quizzesService.findAll(query.noteId);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number): Promise<Quiz> {
    return this.quizzesService.findOne(id);
  }

  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateQuizDto,
  ): Promise<Quiz> {
    return this.quizzesService.update(id, dto);
  }

  @Patch(':id/approve')
  @HttpCode(HttpStatus.OK)
  approve(@Param('id', ParseIntPipe) id: number): Promise<Quiz> {
    return this.quizzesService.approve(id);
  }

  @Post(':id/submit')
  @HttpCode(HttpStatus.OK)
  submit(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: SubmitQuizDto,
  ): Promise<QuizResult> {
    return this.quizzesService.submitAnswers(id, dto);
  }
}
